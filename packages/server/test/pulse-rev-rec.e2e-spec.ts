// PulseARR B4: revenue recognition against the real company database. Stripe objects are stored the way a Stripe
// sync stores them, the schedules are built and checked against the hand-worked cases in test/fixtures/pulse-revrec,
// and the monthly journals are posted into the books. Jobs are not queued here: the queues are replaced by recorders.
import * as request from 'supertest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ClsService } from 'nestjs-cls';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  app,
  AuthorizationHeader,
  authenticatedUserId,
  orgainzationId,
} from './init-app-test';
import { TABLES } from '../src/modules/PulseStripe/lib/rows';
import { PulseStripeEvents } from '../src/modules/PulseStripe/PulseStripe.constants';
import { PulseStripeBooksService } from '../src/modules/PulseStripe/services/PulseStripeBooks.service';
import { PulseStripeQueueService } from '../src/modules/PulseStripe/services/PulseStripeQueue.service';
import { PulseStripeSourceService } from '../src/modules/PulseStripe/services/PulseStripeSource.service';
import {
  PulseStripeStoreService,
  StoreCtx,
} from '../src/modules/PulseStripe/services/PulseStripeStore.service';
import { PulseMetricsQueueService } from '../src/modules/PulseMetrics/services/PulseMetricsQueue.service';
import { planPostings } from '../src/modules/PulseRevRec/lib/posting';
import { PulseRevRecBuildService } from '../src/modules/PulseRevRec/services/PulseRevRecBuild.service';
import { PulseRevRecPostService } from '../src/modules/PulseRevRec/services/PulseRevRecPost.service';
import { PulseRevRecQueueService } from '../src/modules/PulseRevRec/services/PulseRevRecQueue.service';
import { PulseRevRecReadService } from '../src/modules/PulseRevRec/services/PulseRevRecRead.service';
import { TransactionsLockingService } from '../src/modules/TransactionsLocking/commands/CommandTransactionsLockingService';
import { TransactionsLockingGroup } from '../src/modules/TransactionsLocking/types/TransactionsLocking.types';
import { DeleteManualJournalService } from '../src/modules/ManualJournals/commands/DeleteManualJournal.service';

type Obj = Record<string, any>;

const queued: { name: string; args: any[] }[] = [];
let cls: ClsService;
let sources: PulseStripeSourceService;
let store: PulseStripeStoreService;
let build: PulseRevRecBuildService;
let read: PulseRevRecReadService;
let post: PulseRevRecPostService;
let books: PulseStripeBooksService;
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

const expected = (name: string): Record<string, number> =>
  JSON.parse(
    readFileSync(
      join(__dirname, 'fixtures', 'pulse-revrec', `${name}.json`),
      'utf8',
    ),
  ).expected.recognized;

// ---------- Stripe objects ----------

/** Unix seconds for a UTC day, at an hour. */
const at = (day: string, hour = 0) =>
  Date.parse(`${day}T${String(hour).padStart(2, '0')}:00:00Z`) / 1000;

const line = (
  id: string,
  sub: string,
  amount: number,
  start: string,
  end: string,
  proration = false,
) => ({
  id,
  object: 'line_item',
  amount,
  currency: 'usd',
  subscription: sub,
  type: 'subscription',
  proration,
  discount_amounts: [],
  period: { start: at(start), end: at(end) },
});

const invoice = (
  id: string,
  customer: string,
  sub: string,
  paidDay: string,
  lines: Obj[],
  extra: Obj = {},
) => {
  const total = lines.reduce((a, l) => a + l.amount, 0);
  return {
    id,
    object: 'invoice',
    customer,
    subscription: sub,
    status: 'paid',
    currency: 'usd',
    created: at(paidDay, 12),
    status_transitions: {
      finalized_at: at(paidDay, 12),
      paid_at: at(paidDay, 12),
    },
    amount_due: Math.max(0, total),
    amount_paid: Math.max(0, total),
    amount_remaining: 0,
    subtotal: total,
    total,
    total_excluding_tax: total,
    ending_balance: 0,
    lines: { data: lines, has_more: false },
    ...extra,
  };
};

const subscription = (
  id: string,
  customer: string,
  start: string,
  endedAt?: number,
) => ({
  id,
  object: 'subscription',
  customer,
  status: endedAt ? 'canceled' : 'active',
  currency: 'usd',
  created: at(start),
  start_date: at(start),
  ended_at: endedAt ?? null,
  items: { data: [], has_more: false },
});

const customer = (id: string, name: string) => ({
  id,
  object: 'customer',
  name,
  email: `${id}@example.com`,
  currency: 'usd',
  created: at('2026-01-01'),
});

const ctx = (): StoreCtx => ({
  sourceId,
  stripe: {
    listAll: async () => {
      throw new Error('no Stripe calls in this test');
    },
  } as any,
});

/** Store the four customers of the test company. */
const storeAll = () =>
  inOrg(async () => {
    const t = new Date().toISOString();
    const c = ctx();
    await store.customers(
      c,
      [
        customer('cus_rr_up', 'Upgrade Co'),
        customer('cus_rr_down', 'Downgrade Co'),
        customer('cus_rr_ref', 'Refund Co'),
        customer('cus_rr_tax', 'Tax Co'),
      ],
      t,
    );
    await store.subscriptions(
      c,
      [
        subscription('sub_rr_up', 'cus_rr_up', '2026-01-01'),
        subscription('sub_rr_down', 'cus_rr_down', '2026-01-01'),
        subscription(
          'sub_rr_ref',
          'cus_rr_ref',
          '2026-01-01',
          at('2026-04-01', 15),
        ),
        subscription('sub_rr_tax', 'cus_rr_tax', '2026-03-01'),
      ],
      t,
    );
    await store.invoices(
      c,
      [
        // Upgrade mid-term (upgrade_mid_term.json).
        invoice('in_rr_up_1', 'cus_rr_up', 'sub_rr_up', '2026-01-01', [
          line('il_rr_up_1', 'sub_rr_up', 120000, '2026-01-01', '2027-01-01'),
        ]),
        invoice('in_rr_up_2', 'cus_rr_up', 'sub_rr_up', '2026-07-01', [
          line(
            'il_rr_up_2',
            'sub_rr_up',
            -60000,
            '2026-07-01',
            '2027-01-01',
            true,
          ),
          line(
            'il_rr_up_3',
            'sub_rr_up',
            120000,
            '2026-07-01',
            '2027-01-01',
            true,
          ),
        ]),
        // Downgrade with a credit kept on the balance (downgrade_with_credit.json).
        invoice('in_rr_dn_1', 'cus_rr_down', 'sub_rr_down', '2026-01-01', [
          line('il_rr_dn_1', 'sub_rr_down', 240000, '2026-01-01', '2027-01-01'),
        ]),
        invoice(
          'in_rr_dn_2',
          'cus_rr_down',
          'sub_rr_down',
          '2026-07-01',
          [
            line(
              'il_rr_dn_2',
              'sub_rr_down',
              -120000,
              '2026-07-01',
              '2027-01-01',
              true,
            ),
            line(
              'il_rr_dn_3',
              'sub_rr_down',
              60000,
              '2026-07-01',
              '2027-01-01',
              true,
            ),
          ],
          { ending_balance: -60000 },
        ),
        invoice(
          'in_rr_dn_3',
          'cus_rr_down',
          'sub_rr_down',
          '2027-01-01',
          [
            line(
              'il_rr_dn_4',
              'sub_rr_down',
              120000,
              '2027-01-01',
              '2028-01-01',
            ),
          ],
          { starting_balance: -60000, amount_paid: 60000 },
        ),
        // Refund and cancel (refund_and_cancel.json).
        invoice('in_rr_rf_1', 'cus_rr_ref', 'sub_rr_ref', '2026-01-01', [
          line('il_rr_rf_1', 'sub_rr_ref', 120000, '2026-01-01', '2027-01-01'),
        ]),
        // $100 for March plus $10 tax; half the $110 refunded on Mar 20.
        invoice(
          'in_rr_tx_1',
          'cus_rr_tax',
          'sub_rr_tax',
          '2026-03-01',
          [line('il_rr_tx_1', 'sub_rr_tax', 10000, '2026-03-01', '2026-04-01')],
          { total: 11000, total_excluding_tax: 10000, amount_paid: 11000 },
        ),
        // Not paid: not counted.
        {
          ...invoice(
            'in_rr_tx_open',
            'cus_rr_tax',
            'sub_rr_tax',
            '2026-04-01',
            [
              line(
                'il_rr_tx_2',
                'sub_rr_tax',
                10000,
                '2026-04-01',
                '2026-05-01',
              ),
            ],
          ),
          status: 'open',
          status_transitions: {
            finalized_at: at('2026-04-01', 12),
            paid_at: null,
          },
        },
      ],
      t,
    );
    await store.charges(
      c,
      [
        {
          id: 'ch_rr_rf_1',
          object: 'charge',
          customer: 'cus_rr_ref',
          invoice: 'in_rr_rf_1',
          status: 'succeeded',
          amount: 120000,
          currency: 'usd',
          paid: true,
          created: at('2026-01-01', 12),
        },
        {
          id: 'ch_rr_tx_1',
          object: 'charge',
          customer: 'cus_rr_tax',
          invoice: 'in_rr_tx_1',
          status: 'succeeded',
          amount: 11000,
          currency: 'usd',
          paid: true,
          created: at('2026-03-01', 12),
        },
      ],
      t,
    );
    await store.refunds(
      c,
      [
        {
          id: 're_rr_rf_1',
          object: 'refund',
          charge: 'ch_rr_rf_1',
          amount: 90000,
          currency: 'usd',
          status: 'succeeded',
          created: at('2026-04-01', 15),
        },
      ],
      t,
      'cus_rr_ref',
    );
    await store.refunds(
      c,
      [
        {
          id: 're_rr_tx_1',
          object: 'refund',
          charge: 'ch_rr_tx_1',
          amount: 5500,
          currency: 'usd',
          status: 'succeeded',
          created: at('2026-03-20', 15),
        },
      ],
      t,
      'cus_rr_tax',
    );
  });

/** Remove every Stripe and revenue recognition row of every source, and the sources. */
const dropSources = () =>
  inOrg(async () => {
    const k = sources.knex();
    for (const s of (await k.raw('SELECT id FROM PULSE_STRIPE_SOURCES'))[0]) {
      for (const spec of Object.values(TABLES))
        await k.raw(
          `DELETE FROM ${spec.table.toUpperCase()} WHERE source_id = ?`,
          [s.id],
        );
      await build.remove(s.id);
      await k.raw('DELETE FROM PULSE_STRIPE_SOURCES WHERE id = ?', [s.id]);
    }
  });

/** Delete the journals these tests posted. */
const dropJournals = () =>
  inOrg(async () => {
    const del = app.get(DeleteManualJournalService, { strict: false });
    const [js] = await sources
      .knex()
      .raw("SELECT id FROM MANUAL_JOURNALS WHERE reference LIKE 'revrec:%'");
    for (const j of js) await del.deleteManualJournal(j.id);
  });

const monthsOf = async (customerId: string) =>
  Object.fromEntries(
    (
      await rows(
        `SELECT DATE_FORMAT(month, '%Y-%m') AS m, SUM(amount) AS v FROM PULSE_REV_REC_MONTHS
          WHERE source_id = ? AND customer_id = ? GROUP BY m HAVING v <> 0 ORDER BY m`,
        [sourceId, customerId],
      )
    ).map((r) => [r.m, Number(r.v)]),
  );

const setNow = (iso: string) => {
  read.now = () => new Date(iso);
};

beforeAll(async () => {
  cls = app.get(ClsService);
  sources = app.get(PulseStripeSourceService, { strict: false });
  store = app.get(PulseStripeStoreService, { strict: false });
  build = app.get(PulseRevRecBuildService, { strict: false });
  read = app.get(PulseRevRecReadService, { strict: false });
  post = app.get(PulseRevRecPostService, { strict: false });
  books = app.get(PulseStripeBooksService, { strict: false });

  const rq = app.get(PulseRevRecQueueService, { strict: false });
  for (const name of ['customer', 'all', 'post'] as const)
    jest.spyOn(rq, name).mockImplementation((async (...args: any[]) => {
      queued.push({ name, args });
    }) as any);
  const mq = app.get(PulseMetricsQueueService, { strict: false });
  for (const name of ['customer', 'all', 'daily'] as const)
    jest.spyOn(mq, name).mockImplementation((async () => {}) as any);
  const sq = app.get(PulseStripeQueueService, { strict: false });
  for (const name of [
    'backfill',
    'syncObject',
    'pollEvents',
    'check',
    'book',
  ] as const)
    jest.spyOn(sq, name).mockImplementation((async () => {}) as any);

  await dropJournals();
  await dropSources();
  // Ledger rows of journals an earlier run deleted after the app closed.
  await inOrg(() =>
    sources.knex().raw(
      `DELETE t FROM ACCOUNTS_TRANSACTIONS t LEFT JOIN MANUAL_JOURNALS j ON j.id = t.reference_id
        WHERE t.reference_type = 'Journal' AND j.id IS NULL`,
    ),
  );
  sourceId = await inOrg(async () => {
    const [res] = await sources.knex().raw(
      `INSERT INTO PULSE_STRIPE_SOURCES (kind, account_id, account_name, livemode, currency, status, connected_by, created_at, updated_at)
       VALUES ('stripe_key', 'acct_revrec_test', 'Rev rec test', 0, 'usd', 'live', ?, NOW(), NOW())`,
      [authenticatedUserId],
    );
    return res.insertId as number;
  });
  await storeAll();
  setNow('2026-08-15T12:00:00Z');
  await inOrg(() => build.build(null));
});

beforeEach(() => {
  queued.length = 0;
});

describe('Revenue schedules from the stored Stripe rows', () => {
  it('upgrade mid-term matches the hand-worked months', async () => {
    expect(await monthsOf('cus_rr_up')).toEqual(expected('upgrade_mid_term'));
  });

  it('downgrade with a credit matches the hand-worked months', async () => {
    expect(await monthsOf('cus_rr_down')).toEqual(
      expected('downgrade_with_credit'),
    );
    const credits = await rows(
      "SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, credit FROM PULSE_REV_REC_CREDITS WHERE source_id = ? AND customer_id = ? ORDER BY day",
      [sourceId, 'cus_rr_down'],
    );
    expect(credits.map((c) => [c.day, Number(c.credit)])).toEqual([
      ['2026-07-01', 60000],
      ['2027-01-01', 0],
    ]);
  });

  it('refund and cancel matches the hand-worked months', async () => {
    expect(await monthsOf('cus_rr_ref')).toEqual(expected('refund_and_cancel'));
  });

  it('takes the tax out of a refund and leaves unpaid invoices out', async () => {
    // $100 for March; the $55 refund is $50 of revenue and $5 of tax.
    expect(await monthsOf('cus_rr_tax')).toEqual({ '2026-03': 5000 });
    const [r] = await rows(
      'SELECT amount FROM PULSE_REV_REC_REFUNDS WHERE source_id = ? AND refund_id = ?',
      [sourceId, 're_rr_tx_1'],
    );
    expect(Number(r.amount)).toBe(5000);
    const open = await rows(
      'SELECT * FROM PULSE_REV_REC_LINES WHERE source_id = ? AND invoice_id = ?',
      [sourceId, 'in_rr_tx_open'],
    );
    expect(open).toHaveLength(0);
  });

  it('builds again to the same rows', async () => {
    const q =
      'SELECT invoice_id, line_id, month, amount FROM PULSE_REV_REC_MONTHS WHERE source_id = ? ORDER BY invoice_id, line_id, month';
    const before = await rows(q, [sourceId]);
    await inOrg(() => build.build(['cus_rr_up', 'cus_rr_ref']));
    expect(await rows(q, [sourceId])).toEqual(before);
  });
});

describe('The reports', () => {
  it('month by month totals', async () => {
    const res = await authed(api().get('/pulse-rev-rec'));
    expect(res.status).toBe(200);
    const months = res.body.summary.months as Obj[];
    const jul = months.find((m) => m.month === '2026-07')!;
    // Upgrade Co $200 + Downgrade Co $100.
    expect(jul.recognized).toBe(300);
    expect(jul.billed).toBe(0); // +$600 upgrade and -$600 downgrade
    // Owed at the end of July: Upgrade Co $1,000; Downgrade Co $500 deferred and $600 credit.
    expect(jul.deferred).toBe(1500);
    expect(jul.credit).toBe(600);
    const mar = months.find((m) => m.month === '2026-03')!;
    expect(mar.refunded).toBe(50);
    expect(res.body.summary.month).toBe('2026-08');
  });

  it('deferred revenue by customer, and when it will be earned', async () => {
    const res = await authed(
      api().get('/pulse-rev-rec/deferred').query({ month: '2026-06' }),
    );
    expect(res.status).toBe(200);
    const by = Object.fromEntries(
      (res.body.customers as Obj[]).map((c) => [c.id, c]),
    );
    expect(by.cus_rr_up).toMatchObject({
      name: 'Upgrade Co',
      deferred: 600,
      next_three_months: 300,
      months_four_to_twelve: 300,
      later: 0,
      credit: 0,
    });
    expect(by.cus_rr_down).toMatchObject({
      deferred: 1200,
      next_three_months: 600,
      months_four_to_twelve: 600,
    });
    expect(by.cus_rr_ref).toBeUndefined();
    expect(res.body.totals.deferred).toBe(1800);

    const jul = await authed(
      api().get('/pulse-rev-rec/deferred').query({ month: '2026-07' }),
    );
    const down = (jul.body.customers as Obj[]).find(
      (c) => c.id === 'cus_rr_down',
    )!;
    expect(down).toMatchObject({ deferred: 500, credit: 600 });
  });

  it('refunds made later show apart', async () => {
    const res = await authed(
      api().get('/pulse-rev-rec/deferred').query({ month: '2026-02' }),
    );
    const ref = (res.body.customers as Obj[]).find(
      (c) => c.id === 'cus_rr_ref',
    )!;
    // $1,000 deferred at the end of February: $100 earned in March, then $900 refunded in April.
    expect(ref).toMatchObject({
      deferred: 1000,
      next_three_months: 100,
      refunded_later: 900,
    });
  });

  it('the waterfall', async () => {
    const res = await authed(
      api()
        .get('/pulse-rev-rec/waterfall')
        .query({ from: '2026-01', to: '2026-07' }),
    );
    expect(res.status).toBe(200);
    const col = (m: string) => (res.body.columns as string[]).indexOf(m);
    const row = (m: string) =>
      (res.body.rows as Obj[]).find((r) => r.billed_month === m)!;
    expect(res.body.columns[0]).toBe('2026-01');
    expect(res.body.columns[res.body.columns.length - 1]).toBe('2027-07');
    // Billed in January: $100 + $200 + $100 earned that month; $900 of it refunded.
    expect(row('2026-01').cells[col('2026-01')]).toBe(400);
    expect(row('2026-01').billed).toBe(4800);
    expect(row('2026-01').refunded).toBe(900);
    // Billed in July: Upgrade Co +$100 a month, Downgrade Co -$100 a month.
    expect(row('2026-07').cells[col('2026-07')]).toBe(0);
    expect(res.body.totals[col('2026-07')]).toBe(300);
    // March: $100 + $200 + $100, and Tax Co $50 after its refund.
    expect(res.body.totals[col('2026-03')]).toBe(450);
  });

  it('refuses a bad month', async () => {
    const res = await authed(
      api().get('/pulse-rev-rec/deferred').query({ month: '2026-13' }),
    );
    expect(res.status).toBe(400);
  });
});

describe('Deferred revenue journals', () => {
  it('needs the Stripe books on first', async () => {
    const res = await authed(api().post('/pulse-rev-rec/settings')).send({
      enabled: true,
    });
    expect(res.status).toBe(400);
  });

  it('turns on with a Deferred Revenue account', async () => {
    await inOrg(() => books.save({ enabled: true, from: null }));
    const res = await authed(api().post('/pulse-rev-rec/settings')).send({
      enabled: true,
    });
    expect(res.status).toBe(200);
    expect(res.body.enabled).toBe(true);
    expect(res.body.deferred_account_name).toBe('Deferred Revenue');
    expect(queued).toEqual([{ name: 'all', args: [orgainzationId, true] }]);
  });

  it('posts one journal for each closed month, and the account ends at what is owed', async () => {
    setNow('2026-08-15T12:00:00Z');
    const r = await inOrg(() => post.post());
    const months = await inOrg(() => read.months(sourceId));
    const plan = planPostings(months, '2026-01', '2026-07');
    expect(r).toMatchObject({ created: plan.length, updated: 0, deleted: 0 });
    const posted = await rows(
      'SELECT posting_key, amount FROM PULSE_REV_REC_POSTINGS WHERE source_id = ? ORDER BY posting_key',
      [sourceId],
    );
    expect(posted.map((p) => [p.posting_key, Number(p.amount)])).toEqual(
      plan.map((p) => [p.key, p.amount]).sort(),
    );
    const settings = await inOrg(() => post.settings());
    // Owed at the end of July: $1,000 + $500 + $600 credit.
    expect(settings.check).toMatchObject({
      month: '2026-07',
      owed: 2100,
      in_books: 2100,
      matches: true,
    });
  });

  it('changes nothing when it runs again', async () => {
    const r = await inOrg(() => post.post());
    expect(r).toMatchObject({ created: 0, updated: 0, deleted: 0 });
    expect(r!.unchanged).toBeGreaterThan(0);
  });

  it('posts the next month once it closes', async () => {
    setNow('2026-09-02T12:00:00Z');
    const r = await inOrg(() => post.post());
    expect(r).toMatchObject({ created: 1, updated: 0, deleted: 0 });
    const [aug] = await rows(
      'SELECT amount FROM PULSE_REV_REC_POSTINGS WHERE source_id = ? AND posting_key = ?',
      [sourceId, 'month:2026-08'],
    );
    // August earns $200 + $100 of what was owed.
    expect(Number(aug.amount)).toBe(-30000);
  });

  it('starts with an opening journal when the books start later', async () => {
    await inOrg(() => books.save({ enabled: true, from: '2026-07-01' }));
    const r = await inOrg(() => post.post());
    expect(r!.created).toBe(1); // the opening journal
    const keys = (
      await rows(
        'SELECT posting_key, amount FROM PULSE_REV_REC_POSTINGS WHERE source_id = ? ORDER BY posting_key',
        [sourceId],
      )
    ).map((p) => [p.posting_key, Number(p.amount)]);
    // Owed at the end of June: $600 + $1,200.
    expect(keys).toEqual([
      ['month:2026-07', 30000],
      ['month:2026-08', -30000],
      ['opening', 180000],
    ]);
    const settings = await inOrg(() => post.settings());
    expect(settings.check).toMatchObject({ owed: 1800, matches: true });
  });

  it('leaves journals in locked months alone, and says so (B6)', async () => {
    const locking = app.get(TransactionsLockingService, { strict: false });
    await inOrg(() =>
      locking.commandTransactionsLocking(TransactionsLockingGroup.All, {
        module: TransactionsLockingGroup.All,
        lockToDate: '2026-08-31T12:00:00Z' as unknown as Date,
        reason: 'test',
      }),
    );
    try {
      // Starting the books earlier would change every journal; they are all in locked months.
      await inOrg(() => books.save({ enabled: true, from: '2026-06-01' }));
      const r = await inOrg(() => post.post());
      expect(r).toMatchObject({ created: 0, updated: 0, deleted: 0 });
      const keys = (
        await rows(
          'SELECT posting_key FROM PULSE_REV_REC_POSTINGS WHERE source_id = ? ORDER BY posting_key',
          [sourceId],
        )
      ).map((p) => p.posting_key);
      expect(keys).toEqual(['month:2026-07', 'month:2026-08', 'opening']);
      const [src] = await rows(
        'SELECT revrec_error FROM PULSE_STRIPE_SOURCES WHERE id = ?',
        [sourceId],
      );
      expect(src.revrec_error).toContain('locked through 2026-08-31');
    } finally {
      await inOrg(() =>
        locking.cancelTransactionLocking(TransactionsLockingGroup.All, {
          reason: 'test',
        }),
      );
      await inOrg(() => books.save({ enabled: true, from: '2026-07-01' }));
    }
    const again = await inOrg(() => post.post());
    expect(again).toMatchObject({ created: 0, updated: 0, deleted: 0 });
  });
});

describe('Keeping the schedules current', () => {
  it('queues the customer when one of its invoices changes', async () => {
    await inOrg(() =>
      app.get(EventEmitter2).emitAsync(PulseStripeEvents.Synced, {
        organizationId: orgainzationId,
        sourceId,
        objectType: 'invoice',
        objectId: 'in_rr_up_2',
      }),
    );
    expect(queued).toEqual([
      { name: 'customer', args: [orgainzationId, 'cus_rr_up'] },
    ]);
  });

  it('disconnecting deletes the schedules and keeps the journals', async () => {
    const res = await authed(api().delete('/pulse-stripe'));
    expect(res.status).toBe(200);
    for (const t of [
      'PULSE_REV_REC_LINES',
      'PULSE_REV_REC_MONTHS',
      'PULSE_REV_REC_REFUNDS',
      'PULSE_REV_REC_CREDITS',
      'PULSE_REV_REC_POSTINGS',
    ]) {
      const [{ n }] = await rows(
        `SELECT COUNT(*) AS n FROM ${t} WHERE source_id = ?`,
        [sourceId],
      );
      expect([t, Number(n)]).toEqual([t, 0]);
    }
    const [{ n }] = await rows(
      "SELECT COUNT(*) AS n FROM MANUAL_JOURNALS WHERE reference LIKE 'revrec:%'",
    );
    expect(Number(n)).toBe(3);
  });
});

// Inside a describe, so it runs before init-app-test closes the app (and its ledger listeners).
describe('Cleaning up', () => {
  afterAll(async () => {
    read.now = () => new Date();
    await dropJournals();
    await dropSources();
  });

  it('deleting a journal takes it out of the ledger', async () => {
    const [j] = await rows(
      "SELECT id FROM MANUAL_JOURNALS WHERE reference LIKE 'revrec:%' ORDER BY id LIMIT 1",
    );
    await inOrg(() =>
      app
        .get(DeleteManualJournalService, { strict: false })
        .deleteManualJournal(j.id),
    );
    const [{ n }] = await rows(
      "SELECT COUNT(*) AS n FROM ACCOUNTS_TRANSACTIONS WHERE reference_type = 'Journal' AND reference_id = ?",
      [j.id],
    );
    expect(Number(n)).toBe(0);
  });
});
