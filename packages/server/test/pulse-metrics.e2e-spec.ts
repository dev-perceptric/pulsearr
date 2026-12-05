// PulseARR B3: SaaS metrics against the real company database. The hand-checked Stripe histories in
// test/fixtures/pulse-mrr are stored the way a Stripe sync stores them, built, and read back through the API.
// Jobs are not queued here: the queues are replaced by recorders.
import * as request from 'supertest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ClsService } from 'nestjs-cls';
import {
  app,
  AuthorizationHeader,
  authenticatedUserId,
  orgainzationId,
} from './init-app-test';
import { eventRow, parseEvent } from '../src/modules/PulseStripe/lib/webhook';
import { mysqlTime, TABLES } from '../src/modules/PulseStripe/lib/rows';
import {
  PulseStripeEvents,
  PulseStripeEvent,
} from '../src/modules/PulseStripe/PulseStripe.constants';
import { PulseStripeQueueService } from '../src/modules/PulseStripe/services/PulseStripeQueue.service';
import { PulseStripeSourceService } from '../src/modules/PulseStripe/services/PulseStripeSource.service';
import {
  PulseStripeStoreService,
  StoreCtx,
} from '../src/modules/PulseStripe/services/PulseStripeStore.service';
import { PulseFxService } from '../src/modules/PulseMetrics/services/PulseFx.service';
import { PulseMetricsBuildService } from '../src/modules/PulseMetrics/services/PulseMetricsBuild.service';
import { PulseMetricsQueueService } from '../src/modules/PulseMetrics/services/PulseMetricsQueue.service';
import { PulseRevRecQueueService } from '../src/modules/PulseRevRec/services/PulseRevRecQueue.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

type Obj = Record<string, any>;
type Fixture = {
  name: string;
  currency: string;
  asOf: string;
  stripe: Obj;
  fx?: { day: string; base: string; quote: string; rate: string }[];
  expected: { mrr: number; movements: Obj[] };
};

const DIR = join(__dirname, 'fixtures', 'pulse-mrr');
const fixtures: Fixture[] = readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => JSON.parse(readFileSync(join(DIR, f), 'utf8')));

const queued: { name: string; args: any[] }[] = [];
let cls: ClsService;
let sources: PulseStripeSourceService;
let store: PulseStripeStoreService;
let build: PulseMetricsBuildService;
let fx: PulseFxService;
let sourceId = 0;

const api = () => request(app.getHttpServer());
const authed = (r: request.Test) =>
  r
    .set('Authorization', AuthorizationHeader)
    .set('organization-id', orgainzationId);

const inOrg = <T>(fn: () => Promise<T>): Promise<T> =>
  cls.run(async () => {
    cls.set('organizationId', orgainzationId);
    cls.set('userId', authenticatedUserId);
    await cls.resolveProxyProviders();
    return fn();
  });

const rows = (sql: string, args: unknown[] = []) =>
  inOrg(async () => (await sources.knex().raw(sql, args))[0] as Obj[]);

const ctx = (): StoreCtx => ({
  sourceId,
  stripe: {
    listAll: async () => {
      throw new Error('no Stripe calls in this test');
    },
  } as any,
});

/** Store a fixture's Stripe objects the way the sync does. */
const storeFixture = (f: Fixture) =>
  inOrg(async () => {
    const at = new Date().toISOString();
    const s = f.stripe;
    const c = ctx();
    await store.customers(c, [s.customer], at);
    if (s.prices?.length) await store.prices(c, s.prices, at);
    if (s.coupons?.length) await store.coupons(c, s.coupons, at);
    if (s.subscriptions?.length)
      await store.subscriptions(c, s.subscriptions, at);
    if (s.invoices?.length) await store.invoices(c, s.invoices, at);
    if (s.charges?.length) await store.charges(c, s.charges, at);
    if (s.refunds?.length) await store.refunds(c, s.refunds, at, s.customer.id);
    for (const e of s.events ?? []) {
      const parsed = parseEvent(e);
      if (!parsed) continue;
      const r = eventRow(parsed);
      await sources.knex().raw(
        `INSERT IGNORE INTO PULSE_STRIPE_EVENTS (source_id, id, type, created, object_id, customer_id, changed, sync_type, sync_id, received_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sourceId,
          r.id,
          r.type,
          mysqlTime(r.created),
          r.object_id,
          r.customer_id,
          r.changed ? JSON.stringify(r.changed) : null,
          r.sync_type,
          r.sync_id,
          mysqlTime(at),
        ],
      );
    }
  });

const fxKeys = fixtures.flatMap((f) => f.fx ?? []);
const clearFx = () =>
  Promise.all(
    fxKeys.map((r) =>
      fx['fxModel']
        .knex()
        .raw(
          'DELETE FROM PULSE_FX_RATES WHERE DAY = ? AND BASE = ? AND QUOTE = ?',
          [r.day, r.base, r.quote],
        ),
    ),
  );

/** Remove every Stripe and metrics row of the test source, and the source. */
const dropSource = () =>
  inOrg(async () => {
    const k = sources.knex();
    const [src] = (await k.raw('SELECT id FROM PULSE_STRIPE_SOURCES'))[0];
    for (const s of (await k.raw('SELECT id FROM PULSE_STRIPE_SOURCES'))[0]) {
      for (const spec of Object.values(TABLES))
        await k.raw(
          `DELETE FROM ${spec.table.toUpperCase()} WHERE source_id = ?`,
          [s.id],
        );
      await k.raw('DELETE FROM PULSE_STRIPE_EVENTS WHERE source_id = ?', [
        s.id,
      ]);
      await build.remove(s.id);
      await k.raw('DELETE FROM PULSE_STRIPE_SOURCES WHERE id = ?', [s.id]);
    }
    return src;
  });

beforeAll(async () => {
  cls = app.get(ClsService);
  sources = app.get(PulseStripeSourceService, { strict: false });
  store = app.get(PulseStripeStoreService, { strict: false });
  build = app.get(PulseMetricsBuildService, { strict: false });
  fx = app.get(PulseFxService, { strict: false });

  const mq = app.get(PulseMetricsQueueService, { strict: false });
  for (const name of ['customer', 'all', 'daily'] as const)
    jest.spyOn(mq, name).mockImplementation((async (...args: any[]) => {
      queued.push({ name, args });
    }) as any);
  const rq = app.get(PulseRevRecQueueService, { strict: false });
  for (const name of ['customer', 'all', 'post'] as const)
    jest.spyOn(rq, name).mockImplementation((async () => {}) as any);
  const sq = app.get(PulseStripeQueueService, { strict: false });
  for (const name of [
    'backfill',
    'syncObject',
    'pollEvents',
    'check',
    'book',
  ] as const)
    jest.spyOn(sq, name).mockImplementation((async () => {}) as any);

  await dropSource();
  sourceId = await inOrg(async () => {
    const [res] = await sources.knex().raw(
      `INSERT INTO PULSE_STRIPE_SOURCES (kind, account_id, account_name, livemode, currency, status, created_at, updated_at)
       VALUES ('stripe_key', 'acct_metrics_test', 'Metrics test', 0, 'usd', 'live', NOW(), NOW())`,
    );
    return res.insertId as number;
  });
  await clearFx();
  for (const r of fxKeys)
    await fx['fxModel']
      .knex()
      .raw(
        'INSERT INTO PULSE_FX_RATES (DAY, BASE, QUOTE, RATE) VALUES (?, ?, ?, ?)',
        [r.day, r.base, r.quote, r.rate],
      );
  for (const f of fixtures) await storeFixture(f);
});

afterAll(async () => {
  build.today = () => new Date().toISOString().slice(0, 10);
  await dropSource();
  await clearFx();
});

beforeEach(() => {
  queued.length = 0;
});

describe('MRR from the stored Stripe rows', () => {
  for (const f of fixtures) {
    it(`fixture ${f.name}: movements and MRR to the cent`, async () => {
      const id = f.stripe.customer.id;
      build.today = () => f.asOf;
      const summary = await inOrg(() => build.build([id]));
      expect(summary).toMatchObject({ customers: 1, built: 1, failed: 0 });

      const moves = await rows(
        `SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, kind, amount, original_amount, original_currency, cause_type, cause_id
           FROM PULSE_MRR_MOVEMENTS WHERE source_id = ? AND customer_id = ? ORDER BY at, id`,
        [sourceId, id],
      );
      expect(
        moves.map((m) => ({
          day: m.day,
          kind: m.kind,
          amount: Number(m.amount),
          cause: { type: m.cause_type, id: m.cause_id },
        })),
      ).toEqual(
        f.expected.movements.map((m) => ({
          day: m.day,
          kind: m.kind,
          amount: m.amount,
          cause: m.cause,
        })),
      );
      f.expected.movements.forEach((m, i) => {
        if (m.originalCurrency) {
          expect(moves[i].original_currency).toBe(m.originalCurrency);
          expect(Number(moves[i].original_amount)).toBe(m.originalAmount);
        }
      });
      const [c] = await rows(
        'SELECT mrr, error FROM PULSE_MRR_CUSTOMERS WHERE source_id = ? AND customer_id = ?',
        [sourceId, id],
      );
      expect(c.error).toBeNull();
      expect(Number(c.mrr)).toBe(f.expected.mrr);

      // The same through the customer page.
      const res = await authed(api().get(`/pulse-metrics/customers/${id}`));
      expect(res.status).toBe(200);
      expect(res.body.mrr).toBe(f.expected.mrr / 100);
      expect(res.body.movements).toHaveLength(f.expected.movements.length);
    });
  }

  it('builds every customer again to the same rows', async () => {
    const before = await rows(
      'SELECT customer_id, day, kind, amount FROM PULSE_MRR_MOVEMENTS WHERE source_id = ? ORDER BY customer_id, at, id',
      [sourceId],
    );
    // Each fixture as of its own day, as above.
    for (const f of fixtures) {
      build.today = () => f.asOf;
      await inOrg(() => build.build([f.stripe.customer.id]));
    }
    const after = await rows(
      'SELECT customer_id, day, kind, amount FROM PULSE_MRR_MOVEMENTS WHERE source_id = ? ORDER BY customer_id, at, id',
      [sourceId],
    );
    expect(after).toEqual(before);
  });

  it('keeps a customer it cannot build, with the reason, and says so', async () => {
    const eur = fixtures.find((f) => f.name === 'euro_customer_usd_workspace')!;
    await clearFx();
    build.today = () => eur.asOf;
    const summary = await inOrg(() => build.build([eur.stripe.customer.id]));
    expect(summary).toMatchObject({ built: 0, failed: 1 });
    const [c] = await rows(
      'SELECT mrr, error FROM PULSE_MRR_CUSTOMERS WHERE source_id = ? AND customer_id = ?',
      [sourceId, eur.stripe.customer.id],
    );
    expect(c.error).toBeTruthy();
    expect(Number(c.mrr)).toBe(eur.expected.mrr);
    const [s] = await rows(
      'SELECT metrics_error FROM PULSE_STRIPE_SOURCES WHERE id = ?',
      [sourceId],
    );
    expect(s.metrics_error).toContain('1 customer');
    for (const r of fxKeys)
      await fx['fxModel']
        .knex()
        .raw(
          'INSERT INTO PULSE_FX_RATES (DAY, BASE, QUOTE, RATE) VALUES (?, ?, ?, ?)',
          [r.day, r.base, r.quote, r.rate],
        );
    await inOrg(() => build.build([eur.stripe.customer.id]));
    const [ok] = await rows(
      'SELECT error FROM PULSE_MRR_CUSTOMERS WHERE source_id = ? AND customer_id = ?',
      [sourceId, eur.stripe.customer.id],
    );
    expect(ok.error).toBeNull();
  });
});

describe('The dashboard numbers', () => {
  const TO = '2026-04-30';
  const FROM = '2026-04-01';
  const sumUpTo = async (day: string) =>
    Number(
      (
        await rows(
          'SELECT COALESCE(SUM(amount), 0) AS v FROM PULSE_MRR_MOVEMENTS WHERE source_id = ? AND day <= ?',
          [sourceId, day],
        )
      )[0].v,
    );

  beforeAll(async () => {
    build.today = () => '2026-06-30';
    await inOrg(() => build.daily());
  });

  it('adds up to the movements', async () => {
    const res = await authed(
      api().get('/pulse-metrics').query({ from: FROM, to: TO }),
    );
    expect(res.status).toBe(200);
    const m = res.body.metrics;
    const end = await sumUpTo(TO);
    const start = await sumUpTo('2026-03-31');
    expect(res.body.connected).toBe(true);
    expect(m.mrr.value).toBe(end / 100);
    expect(m.arr.value).toBe((end * 12) / 100);
    expect(m.net_new_mrr.value).toBe((end - start) / 100);
    expect(m.mrr.previous).toBe(start / 100);
    const parts =
      m.new_mrr.value +
      m.expansion_mrr.value +
      m.reactivation_mrr.value -
      m.contraction_mrr.value -
      m.churned_mrr.value;
    expect(Math.round(parts * 100)).toBe(end - start);

    const [{ n }] = await rows(
      `SELECT COUNT(*) AS n FROM PULSE_MRR_CUSTOMER_DAYS
        WHERE source_id = ? AND mrr > 0 AND from_day <= ? AND (to_day IS NULL OR to_day >= ?)`,
      [sourceId, TO, TO],
    );
    expect(m.active_customers.value).toBe(Number(n));
    expect(m.arpu.value).toBe(Math.round(end / Number(n)) / 100);
    expect(res.body.series).toHaveLength(12);
    expect(res.body.series[11].period).toBe('2026-04-01');
    expect(res.body.series[11].mrr).toBe(end / 100);
    expect(res.body.cash).toHaveProperty('cash');
    expect(res.body.cash).toHaveProperty('runway_months');
  });

  it('refuses a bad date', async () => {
    const res = await authed(
      api().get('/pulse-metrics').query({ from: '2026-13-01' }),
    );
    expect(res.status).toBe(400);
  });

  it('lists customers by MRR and finds one by name', async () => {
    const res = await authed(api().get('/pulse-metrics/customers'));
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(fixtures.length);
    const mrrs = res.body.customers.map((c: Obj) => c.mrr);
    expect([...mrrs].sort((a, b) => b - a)).toEqual(mrrs);
    const one = await authed(
      api().get('/pulse-metrics/customers').query({ search: 'Pinecrest' }),
    );
    expect(one.body.customers.map((c: Obj) => c.id)).toEqual(['cus_cape']);
  });

  it('says no such customer', async () => {
    const res = await authed(api().get('/pulse-metrics/customers/cus_nobody'));
    expect(res.status).toBe(404);
  });
});

describe('Keeping the metrics current', () => {
  const emit = (e: string, p: Partial<PulseStripeEvent>) =>
    inOrg(() =>
      app.get(EventEmitter2).emitAsync(e, {
        organizationId: orgainzationId,
        sourceId,
        ...p,
      }),
    );

  it('queues the customer when one of its Stripe objects changes', async () => {
    await emit(PulseStripeEvents.Synced, {
      objectType: 'subscription',
      objectId: 'sub_cape',
    });
    expect(queued).toEqual([
      { name: 'customer', args: [orgainzationId, 'cus_cape'] },
    ]);
  });

  it('queues everyone when a price changes or an import ends', async () => {
    await emit(PulseStripeEvents.Synced, {
      objectType: 'price',
      objectId: 'price_x',
    });
    await emit(PulseStripeEvents.Imported, {});
    expect(queued).toEqual([
      { name: 'all', args: [orgainzationId] },
      { name: 'all', args: [orgainzationId, true] },
    ]);
  });

  it('ignores objects that move no MRR', async () => {
    await emit(PulseStripeEvents.Synced, {
      objectType: 'payout',
      objectId: 'po_1',
    });
    expect(queued).toEqual([]);
  });

  it('rebuild queues a build of everyone', async () => {
    const res = await authed(api().post('/pulse-metrics/rebuild'));
    expect(res.status).toBe(200);
    expect(queued).toEqual([{ name: 'all', args: [orgainzationId, true] }]);
  });
});

describe('Currency rates', () => {
  it('reads the ECB file and stores each rate once', async () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?><gesmes:Envelope><Cube>
      <Cube time="2026-11-30"><Cube currency="USD" rate="1.0512"/><Cube currency="GBP" rate="0.8301"/></Cube>
      <Cube time="2026-11-27"><Cube currency="USD" rate="1.0498"/></Cube></Cube></gesmes:Envelope>`;
    const real = fx.fetch;
    fx.fetch = (async () =>
      new Response(xml, { status: 200 })) as unknown as typeof fetch;
    const del = () =>
      fx['fxModel']
        .knex()
        .raw(
          "DELETE FROM PULSE_FX_RATES WHERE DAY IN ('2026-11-30', '2026-11-27')",
        );
    try {
      await del();
      expect(await fx.load()).toBe(3);
      expect(await fx.load()).toBe(0);
      const got = (await fx.rates(['gbp'])).filter(
        (r) => r.day === '2026-11-30',
      );
      expect(got).toEqual([
        {
          day: '2026-11-30',
          base: 'eur',
          quote: 'gbp',
          rate: expect.any(String),
        },
      ]);
      expect(Number(got[0].rate)).toBe(0.8301);
    } finally {
      fx.fetch = real;
      await del();
    }
  });
});

describe('5,000 customers', () => {
  const N = 5000;

  beforeAll(async () => {
    await inOrg(async () => {
      await build.remove(sourceId);
      const k = sources.knex();
      // Each customer starts some day in the last two years; a third expand later, a fifth churn.
      const start = Date.UTC(2025, 0, 1) / 86400000;
      const day = (n: number) =>
        new Date(n * 86400000).toISOString().slice(0, 10);
      const moves: unknown[][] = [];
      const days: unknown[][] = [];
      const custs: unknown[][] = [];
      const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
      for (let i = 0; i < N; i++) {
        const id = `cus_perf_${String(i).padStart(5, '0')}`;
        const d0 = start + (i % 690);
        const base = 1000 + (i % 40) * 500;
        let mrr = base;
        const sid = `sub_perf_${i}`;
        const mv = (d: number, kind: string, amount: number, before: number) =>
          moves.push([
            sourceId,
            id,
            sid,
            day(d),
            `${day(d)} 00:00:00`,
            kind,
            amount,
            before,
            before + amount,
            'usd',
            amount,
            'usd',
            '1',
            'invoice',
            `in_${i}_${d}`,
          ]);
        mv(d0, 'new', base, 0);
        let from = d0;
        if (i % 3 === 0) {
          const d1 = d0 + 60;
          days.push([
            sourceId,
            id,
            day(from),
            day(d1 - 1),
            mrr,
            mrr,
            'usd',
            '1',
          ]);
          mv(d1, 'expansion', 1000, mrr);
          mrr += 1000;
          from = d1;
        }
        if (i % 5 === 0) {
          const d2 = from + 90;
          days.push([
            sourceId,
            id,
            day(from),
            day(d2 - 1),
            mrr,
            mrr,
            'usd',
            '1',
          ]);
          mv(d2, 'churn', -mrr, mrr);
          days.push([sourceId, id, day(d2), null, 0, 0, 'usd', '1']);
          custs.push([sourceId, id, 0, 'usd', 0, day(d0), day(d2), now]);
        } else {
          days.push([sourceId, id, day(from), null, mrr, mrr, 'usd', '1']);
          custs.push([sourceId, id, mrr, 'usd', mrr, day(d0), day(from), now]);
        }
      }
      const insert = async (sql: string, cols: number, list: unknown[][]) => {
        for (let i = 0; i < list.length; i += 1000) {
          const chunk = list.slice(i, i + 1000);
          await k.raw(
            `${sql} VALUES ${chunk.map(() => `(${Array(cols).fill('?').join(', ')})`).join(', ')}`,
            chunk.flat(),
          );
        }
      };
      await insert(
        'INSERT INTO PULSE_MRR_MOVEMENTS (source_id, customer_id, subscription_id, day, at, kind, amount, mrr_before, mrr_after, currency, original_amount, original_currency, rate, cause_type, cause_id)',
        15,
        moves,
      );
      await insert(
        'INSERT INTO PULSE_MRR_CUSTOMER_DAYS (source_id, customer_id, from_day, to_day, mrr, mrr_native, native_currency, rate)',
        8,
        days,
      );
      await insert(
        'INSERT INTO PULSE_MRR_CUSTOMERS (source_id, customer_id, mrr, native_currency, mrr_native, first_day, last_change, built_at)',
        8,
        custs,
      );
      build.today = () => '2026-12-01';
      await build.daily();
    });
  });

  it('loads the dashboard in under one second', async () => {
    // The first call warms the connection and the query plans.
    await authed(api().get('/pulse-metrics'));
    const t0 = Date.now();
    const res = await authed(api().get('/pulse-metrics'));
    const ms = Date.now() - t0;
    expect(res.status).toBe(200);
    expect(res.body.metrics.active_customers.value).toBeGreaterThan(3000);
    expect(ms).toBeLessThan(1000);
  });

  it('loads the customer list in under one second', async () => {
    const t0 = Date.now();
    const res = await authed(
      api().get('/pulse-metrics/customers').query({ page: 3 }),
    );
    expect(Date.now() - t0).toBeLessThan(1000);
    expect(res.body.total).toBe(N);
    expect(res.body.customers).toHaveLength(50);
  });
});

describe('Disconnecting Stripe', () => {
  it('deletes the metrics', async () => {
    const res = await authed(api().delete('/pulse-stripe'));
    expect(res.status).toBe(200);
    for (const t of [
      'PULSE_MRR_MOVEMENTS',
      'PULSE_MRR_CUSTOMER_DAYS',
      'PULSE_MRR_CUSTOMERS',
      'PULSE_MRR_DAILY',
    ]) {
      const [{ n }] = await rows(
        `SELECT COUNT(*) AS n FROM ${t} WHERE source_id = ?`,
        [sourceId],
      );
      expect(Number(n)).toBe(0);
    }
    const off = await authed(api().get('/pulse-metrics'));
    expect(off.body.connected).toBe(false);
    expect(off.body.cash).toHaveProperty('cash');
  });
});
