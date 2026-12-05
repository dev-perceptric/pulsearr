// PulseARR B1: Stripe connect against a fake Stripe (test/_utils/fake-stripe.ts) and the real company database.
// Jobs are not queued here: the queue is replaced by a recorder, and each test runs the job it expects by hand.
process.env.PULSE_STRIPE_WEBHOOK_SECRET = 'whsec_test_pulsearr';
process.env.PULSE_STRIPE_APP_CLIENT_ID = 'ca_test_pulsearr';
process.env.PULSE_STRIPE_SECRET_KEY = 'sk_test_platform';

import * as request from 'supertest';
import { ClsService } from 'nestjs-cls';
import {
  app,
  AuthorizationHeader,
  authenticatedUserId,
  orgainzationId,
} from './init-app-test';
import { FakeStripe } from './_utils/fake-stripe';
import {
  BACKFILL_OBJECTS,
  OLDER_INVOICES,
} from '../src/modules/PulseStripe/lib';
import { subscriptionRow, TABLES } from '../src/modules/PulseStripe/lib/rows';
import { signatureHeader } from '../src/modules/PulseStripe/lib/webhook';
import { PulseStripeAccount } from '../src/modules/PulseStripe/models/PulseStripeAccount.model';
import { RECONNECT } from '../src/modules/PulseStripe/PulseStripe.constants';
import { WaitError } from '../src/modules/PulseStripe/services/errors';
import { dayIn } from '../src/modules/PulseStripe/lib/books';
import { PulseStripeBackfillService } from '../src/modules/PulseStripe/services/PulseStripeBackfill.service';
import { PulseStripeBooksService } from '../src/modules/PulseStripe/services/PulseStripeBooks.service';
import { PulseStripeQueueService } from '../src/modules/PulseStripe/services/PulseStripeQueue.service';
import { PulseStripeSourceService } from '../src/modules/PulseStripe/services/PulseStripeSource.service';
import { PulseStripeSyncService } from '../src/modules/PulseStripe/services/PulseStripeSync.service';
import { PulseMetricsQueueService } from '../src/modules/PulseMetrics/services/PulseMetricsQueue.service';
import { PulseRevRecQueueService } from '../src/modules/PulseRevRec/services/PulseRevRecQueue.service';

const NOW_S = Math.floor(Date.now() / 1000);
const fake = new FakeStripe();
const queued: { name: string; args: any[] }[] = [];

let cls: ClsService;
let sources: PulseStripeSourceService;
let backfill: PulseStripeBackfillService;
let sync: PulseStripeSyncService;
let books: PulseStripeBooksService;
let sourceId = 0;

const api = () => request(app.getHttpServer());
const authed = (r: request.Test) =>
  r
    .set('Authorization', AuthorizationHeader)
    .set('organization-id', orgainzationId);

/** Run inside the test company, the way a job does. */
const inOrg = <T>(fn: () => Promise<T>): Promise<T> =>
  cls.run(async () => {
    cls.set('organizationId', orgainzationId);
    cls.set('userId', authenticatedUserId);
    await cls.resolveProxyProviders();
    return fn();
  });

const db = () => sources.knex();
const count = (table: string, where: Record<string, unknown> = {}) =>
  inOrg(async () => {
    const [row] = await db()(table)
      .where({ source_id: sourceId, ...where })
      .count({ n: '*' });
    return Number(row.n);
  });
const sendEvent = (
  event: object,
  secret = process.env.PULSE_STRIPE_WEBHOOK_SECRET!,
) => {
  const body = JSON.stringify(event);
  return api()
    .post('/pulse-stripe/webhook')
    .set('Content-Type', 'application/json')
    .set('stripe-signature', signatureHeader(body, secret))
    .send(body);
};
const syncs = () => queued.filter((q) => q.name === 'syncObject');
const runQueuedSyncs = async () => {
  for (const q of syncs()) {
    const [org, src, type, id] = q.args;
    await inOrg(() => sync.syncObject(org, src, type, id));
  }
};

beforeAll(async () => {
  cls = app.get(ClsService);
  sources = app.get(PulseStripeSourceService, { strict: false });
  backfill = app.get(PulseStripeBackfillService, { strict: false });
  sync = app.get(PulseStripeSyncService, { strict: false });
  books = app.get(PulseStripeBooksService, { strict: false });
  sources.deps = {
    fetch: fake.fetch as unknown as typeof fetch,
    retry: { tries: 1, baseMs: 1, maxMs: 1 },
  };

  const queue = app.get(PulseStripeQueueService, { strict: false });
  for (const name of [
    'backfill',
    'syncObject',
    'pollEvents',
    'check',
    'book',
  ] as const) {
    jest.spyOn(queue, name).mockImplementation((async (...args: any[]) => {
      queued.push({ name, args });
    }) as any);
  }
  // B3: Stripe changes queue metrics builds; not run here (test/pulse-metrics.e2e-spec.ts covers them).
  const metrics = app.get(PulseMetricsQueueService, { strict: false });
  for (const name of ['customer', 'all', 'daily'] as const)
    jest.spyOn(metrics, name).mockImplementation((async () => {}) as any);
  // B4: and revenue recognition builds (test/pulse-rev-rec.e2e-spec.ts).
  const revrec = app.get(PulseRevRecQueueService, { strict: false });
  for (const name of ['customer', 'all', 'post'] as const)
    jest.spyOn(revrec, name).mockImplementation((async () => {}) as any);
  // A run left over from a retried test.
  await authed(api().delete('/pulse-stripe'));
});

beforeEach(() => {
  queued.length = 0;
  sources.deps.now = undefined;
});

describe('Stripe connect (restricted key)', () => {
  it('refuses a key that is not a restricted key', async () => {
    const res = await authed(api().post('/pulse-stripe/key')).send({
      key: 'sk_test_123456789012345',
    });
    expect(res.status).toBe(400);
  });

  it('refuses a key that can make changes', async () => {
    fake.canWrite = true;
    const res = await authed(api().post('/pulse-stripe/key')).send({
      key: 'rk_test_abcdefghijklmnop',
    });
    fake.canWrite = false;
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain('can make changes');
  });

  it('connects with a read-only key and queues the import', async () => {
    const res = await authed(api().post('/pulse-stripe/key')).send({
      key: 'rk_test_abcdefghijklmnop',
    });
    expect(res.status).toBe(200);
    expect(res.body.connected).toBe(true);
    expect(res.body.source).toMatchObject({
      kind: 'stripe_key',
      account_id: 'acct_fake1',
      account_name: 'Acme Test',
      livemode: false,
      status: 'importing',
    });
    expect(
      queued
        .filter((q) => q.name === 'backfill')
        .map((q) => q.args[2])
        .sort(),
    ).toEqual([...BACKFILL_OBJECTS].sort());
    sourceId = queued[0].args[1];

    const links = await PulseStripeAccount.query().where({
      accountId: 'acct_fake1',
      livemode: false,
    });
    expect(links).toHaveLength(1);
  });

  it('refuses a second connection', async () => {
    const res = await authed(api().post('/pulse-stripe/key')).send({
      key: 'rk_test_abcdefghijklmnop',
    });
    expect(res.status).toBe(409);
  });
});

describe('Stripe import', () => {
  it('picks up after the last saved page when a job loses its lease', async () => {
    // Page 1 (cus_250 to cus_151) is written, then the connection drops on page 2.
    fake.failNext({
      when: (p, q) =>
        p === '/v1/customers' && q.get('starting_after') === 'cus_151',
      error: 'network',
    });
    await expect(
      inOrg(() => backfill.run(orgainzationId, sourceId, 'customers')),
    ).rejects.toThrow();

    const mid = await inOrg(() => sources.load(sourceId));
    expect(mid!.backfill!.customers).toMatchObject({
      cursor: 'cus_151',
      count: 100,
      done: false,
    });
    expect(await count(TABLES.customers.table)).toBe(100);

    // Another worker runs the job again: it starts from the cursor, and every row is there once.
    await inOrg(() => backfill.run(orgainzationId, sourceId, 'customers'));
    expect(fake.count('/v1/customers', (q) => !q.get('starting_after'))).toBe(
      1,
    );
    expect(await count(TABLES.customers.table)).toBe(250);
    const done = await inOrg(() => sources.load(sourceId));
    expect(done!.backfill!.customers).toMatchObject({ done: true, count: 250 });
  });

  it('waits without using an attempt when Stripe says slow down (429)', async () => {
    fake.failNext({
      when: (p) => p === '/v1/charges',
      error: 429,
      times: Infinity,
    });
    await expect(
      inOrg(() => backfill.run(orgainzationId, sourceId, 'charges')),
    ).rejects.toBeInstanceOf(WaitError);
    fake.failures = [];
    const source = await inOrg(() => sources.load(sourceId));
    expect(source!.status).toBe('importing');
    await inOrg(() => backfill.run(orgainzationId, sourceId, 'charges'));
    expect(await count(TABLES.charges.table)).toBe(1);
  });

  it('loads every object type and goes live', async () => {
    for (const object of BACKFILL_OBJECTS) {
      if (object === 'customers' || object === 'charges') continue;
      await inOrg(() => backfill.run(orgainzationId, sourceId, object));
    }
    // Invoices queue the older ones when they finish.
    expect(
      queued.some((q) => q.name === 'backfill' && q.args[2] === OLDER_INVOICES),
    ).toBe(true);
    await inOrg(() => backfill.run(orgainzationId, sourceId, OLDER_INVOICES));

    const res = await authed(api().get('/pulse-stripe'));
    expect(res.status).toBe(200);
    expect(res.body.source.status).toBe('live');
    expect(res.body.source.import).toMatchObject({
      done: BACKFILL_OBJECTS.length + 1,
      total: BACKFILL_OBJECTS.length + 1,
    });
    expect(res.body.counts).toMatchObject({
      customers: 250,
      subscriptions: 1,
      invoices: 2,
      charges: 1,
      refunds: 1,
      disputes: 0,
      payouts: 1,
      balance_transactions: 3,
    });
    expect(await count(TABLES.invoice_lines.table)).toBe(1);
    expect(await count(TABLES.subscription_items.table)).toBe(1);

    // The payout's transactions keep their payout after the plain transaction list rewrote them.
    const bt = await inOrg(() =>
      db()(TABLES.balance_transactions.table)
        .where({ source_id: sourceId, id: 'txn_charge1' })
        .first(),
    );
    expect(bt.payoutId).toBe('po_1');
    const refund = await inOrg(() =>
      db()(TABLES.refunds.table)
        .where({ source_id: sourceId, id: 're_1' })
        .first(),
    );
    expect(refund.customerId).toBe('cus_001');
  });
});

describe('Stripe webhooks', () => {
  it('refuses a bad signature', async () => {
    const res = await sendEvent(
      fake.event(
        'evt_badsig',
        'customer.updated',
        fake.find('customers', 'cus_001')!,
        NOW_S,
      ),
      'whsec_wrong',
    );
    expect(res.status).toBe(400);
    expect(await count('pulse_stripe_events', { id: 'evt_badsig' })).toBe(0);
  });

  it('stores the same event once and syncs it once', async () => {
    const event = fake.event(
      'evt_dup1',
      'customer.updated',
      fake.find('customers', 'cus_001')!,
      NOW_S + 5,
    );
    const first = await sendEvent(event);
    const second = await sendEvent(event);
    expect(first.status).toBe(200);
    expect(first.body).toEqual({ received: true, companies: 1 });
    expect(second.status).toBe(200);
    expect(await count('pulse_stripe_events', { id: 'evt_dup1' })).toBe(1);
    expect(syncs()).toHaveLength(1);
    expect(syncs()[0].args).toEqual([
      orgainzationId,
      sourceId,
      'customer',
      'cus_001',
    ]);
  });

  it('ends with the current object when events arrive out of order', async () => {
    // Stripe now has the subscription canceled. The newer event arrives first, the older one after it.
    fake.data.subscriptions = [fake.subscription('canceled')];
    await sendEvent(
      fake.event(
        'evt_sub_new',
        'customer.subscription.deleted',
        fake.subscription('canceled'),
        NOW_S + 20,
      ),
    );
    await sendEvent(
      fake.event(
        'evt_sub_old',
        'customer.subscription.updated',
        fake.subscription('active'),
        NOW_S + 10,
      ),
    );
    expect(syncs().map((q) => q.args[3])).toEqual(['sub_1', 'sub_1']);
    await runQueuedSyncs();

    const sub = await inOrg(() =>
      db()(TABLES.subscriptions.table)
        .where({ source_id: sourceId, id: 'sub_1' })
        .first(),
    );
    expect(sub.status).toBe('canceled');
    expect(
      await count('pulse_stripe_events', {
        sync_id: 'sub_1',
        processed_at: null,
      }),
    ).toBe(0);
  });

  it('never lets an older fetch overwrite a newer row', async () => {
    const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
    await inOrg(() =>
      sources.upsertRows(
        sourceId,
        'subscriptions',
        [subscriptionRow(fake.subscription('active'))],
        hourAgo,
      ),
    );
    const sub = await inOrg(() =>
      db()(TABLES.subscriptions.table)
        .where({ source_id: sourceId, id: 'sub_1' })
        .first(),
    );
    expect(sub.status).toBe('canceled');
  });

  it('queues the object again when an event arrives during its sync', async () => {
    let clock = Date.now() + 60_000;
    sources.deps.now = () => clock;
    fake.onGet = async (path) => {
      if (path !== '/v1/customers/cus_002') return;
      fake.onGet = null;
      clock += 1000;
      await sync.recordEvents(orgainzationId, { id: sourceId }, [
        fake.event(
          'evt_during',
          'customer.updated',
          fake.find('customers', 'cus_002')!,
          NOW_S + 30,
        ),
      ]);
    };
    await inOrg(() =>
      sync.syncObject(orgainzationId, sourceId, 'customer', 'cus_002'),
    );
    expect(syncs().map((q) => q.args)).toEqual([
      [orgainzationId, sourceId, 'customer', 'cus_002'],
      [orgainzationId, sourceId, 'customer', 'cus_002', true],
    ]);
  });
});

describe('Stripe event polling', () => {
  it('reads new events once, from the last one it saw', async () => {
    const c = fake.find('customers', 'cus_003')!;
    fake.data.events = [
      fake.event('evt_p2', 'customer.updated', c, NOW_S + 50),
      fake.event('evt_p1', 'customer.updated', c, NOW_S + 40),
    ];
    expect(await inOrg(() => sync.pollEvents(orgainzationId))).toEqual({
      seen: 2,
      stored: 2,
    });
    expect(await inOrg(() => sync.pollEvents(orgainzationId))).toEqual({
      seen: 0,
      stored: 0,
    });
    expect(
      fake.count('/v1/events', (q) => q.get('ending_before') === 'evt_p2'),
    ).toBe(1);

    fake.data.events.unshift(
      fake.event('evt_p3', 'customer.updated', c, NOW_S + 60),
    );
    expect(await inOrg(() => sync.pollEvents(orgainzationId))).toEqual({
      seen: 1,
      stored: 1,
    });
    const source = await inOrg(() => sources.load(sourceId));
    expect(source!.lastEventId).toBe('evt_p3');
    expect(source!.lastSyncedAt).toBeTruthy();
  });

  it('falls back to reading by time when Stripe no longer has the last event', async () => {
    await inOrg(() =>
      db()('pulse_stripe_sources')
        .where({ id: sourceId })
        .update({ last_event_id: 'evt_gone' }),
    );
    const out = await inOrg(() => sync.pollEvents(orgainzationId));
    expect(out).toEqual({ seen: 3, stored: 0 });
  });

  it('nightly check refetches subscriptions', async () => {
    fake.data.subscriptions = [fake.subscription('past_due')];
    expect(await inOrg(() => sync.check())).toEqual({ open: 1, refetched: 0 });
    const sub = await inOrg(() =>
      db()(TABLES.subscriptions.table)
        .where({ source_id: sourceId, id: 'sub_1' })
        .first(),
    );
    expect(sub.status).toBe('past_due');
  });
});

describe('Stripe into the books', () => {
  const TZ = 'America/New_York'; // the test company's time zone
  const day = (s: number) =>
    dayIn(new Date(s * 1000).toISOString().replace('T', ' ').slice(0, 19), TZ);
  let accounts: Record<string, number> = {};

  /** The general ledger of the booked journals, by account: debit minus credit, in dollars. */
  const ledger = () =>
    inOrg(async () => {
      const ids = (
        await db()('pulse_stripe_bookings')
          .where({ source_id: sourceId })
          .whereNotNull('manual_journal_id')
      ).map((b: any) => b.manualJournalId);
      const rows = await db()('accounts_transactions')
        .where('reference_type', 'Journal')
        .whereIn('reference_id', ids)
        .groupBy('account_id')
        .select('account_id')
        .sum({ debit: 'debit', credit: 'credit' });
      return Object.fromEntries(
        rows.map((r: any) => [
          r.accountId,
          Math.round((Number(r.debit) - Number(r.credit)) * 100) / 100,
        ]),
      );
    });

  // Journals outlive a disconnect, so clear the ones an earlier run of these tests left.
  beforeAll(() =>
    inOrg(async () => {
      const ids = (
        await db()('manual_journals')
          .where('journal_type', 'Stripe')
          .select('id')
      ).map((j: any) => j.id);
      await db()('matched_bank_transactions')
        .where('reference_type', 'ManualJournal')
        .whereIn('reference_id', ids)
        .delete();
      await db()('uncategorized_cashflow_transactions')
        .where('description', 'STRIPE TRANSFER')
        .delete();
      await db()('accounts_transactions')
        .where('reference_type', 'Journal')
        .whereIn('reference_id', ids)
        .delete();
      await db()('manual_journals_entries')
        .whereIn('manual_journal_id', ids)
        .delete();
      await db()('manual_journals').whereIn('id', ids).delete();
    }),
  );

  // Leave no bank deposit behind: other test files use bank transaction ids from 1 up.
  afterAll(() =>
    inOrg(async () => {
      const ids = (
        await db()('uncategorized_cashflow_transactions')
          .where('description', 'STRIPE TRANSFER')
          .select('id')
      ).map((r: any) => r.id);
      await db()('matched_bank_transactions')
        .whereIn('uncategorized_transaction_id', ids)
        .delete();
      await db()('uncategorized_cashflow_transactions')
        .whereIn('id', ids)
        .delete();
    }),
  );

  it('turns on, with an account for every kind of activity', async () => {
    const res = await authed(
      api().put('/pulse-stripe/books').send({ enabled: true }),
    );
    expect(res.status).toBe(200);
    expect(res.body.enabled).toBe(true);
    accounts = res.body.accounts;
    for (const role of [
      'clearing',
      'revenue',
      'refunds',
      'disputes',
      'fees',
      'other',
      'payout',
    ])
      expect(accounts[role]).toBeGreaterThan(0);
    const clearing = await inOrg(() =>
      db()('accounts').where({ id: accounts.clearing }).first(),
    );
    expect(clearing.slug).toBe('stripe-clearing');
    const bank = await inOrg(() =>
      db()('accounts').where({ id: accounts.payout }).first(),
    );
    expect(bank.slug).toBe('bank-account');
    expect(queued.some((q) => q.name === 'book' && q.args[1] === true)).toBe(
      true,
    );
  });

  it('refuses a payout account that is not a bank account', async () => {
    const res = await authed(
      api()
        .put('/pulse-stripe/books')
        .send({ accounts: { payout: accounts.revenue } }),
    );
    expect(res.status).toBe(400);
  });

  it('books each day and each payout, and the clearing account ends at zero', async () => {
    const out = await inOrg(() => books.run());
    // The charge's day, the refund's day and the payout.
    expect(out).toMatchObject({ created: 3, updated: 0, deleted: 0 });
    const journals = await inOrg(() =>
      db()('manual_journals')
        .where('journal_type', 'Stripe')
        .orderBy('date')
        .select('journal_number', 'date', 'amount', 'published_at'),
    );
    expect(journals).toHaveLength(3);
    expect(journals.every((j: any) => j.publishedAt)).toBe(true);
    expect(journals.map((j: any) => j.journalNumber)).toContain(
      `ST${sourceId}-PO-po_1`,
    );
    // The payout is booked on the day it reached the bank.
    const payout = journals.find((j: any) =>
      j.journalNumber.endsWith('PO-po_1'),
    );
    const booked =
      payout.date instanceof Date
        ? payout.date.toISOString().slice(0, 10)
        : String(payout.date).slice(0, 10);
    expect(booked).toBe(day(Math.floor(Date.now() / 1000) - 86_400 * 2));

    expect(await ledger()).toEqual({
      [accounts.clearing]: 0, // 48.25 in, 10.00 refunded, 38.25 paid out
      [accounts.revenue]: -50,
      [accounts.refunds]: 10,
      [accounts.fees]: 1.75,
      [accounts.payout]: 38.25,
    });
  });

  it('changes nothing when it runs again', async () => {
    const before = await inOrg(() => db()('manual_journals').count({ n: '*' }));
    expect(await inOrg(() => books.run())).toMatchObject({
      created: 0,
      updated: 0,
      deleted: 0,
      unchanged: 3,
    });
    const after = await inOrg(() => db()('manual_journals').count({ n: '*' }));
    expect(after[0].n).toBe(before[0].n);
  });

  it('finds the payout journal when matching its bank deposit', async () => {
    await inOrg(() =>
      db()('uncategorized_cashflow_transactions')
        .where('description', 'STRIPE TRANSFER')
        .delete(),
    );
    const [id] = await inOrg(() =>
      db()('uncategorized_cashflow_transactions').insert({
        date: day(Math.floor(Date.now() / 1000) - 86_400),
        amount: 38.25,
        currency_code: 'USD',
        account_id: accounts.payout,
        description: 'STRIPE TRANSFER',
        categorized: false,
        created_at: new Date(),
      }),
    );
    // Through the API, the way the Banking page asks.
    const res = await authed(
      api()
        .get('/banking/matching/matched')
        .query({ uncategorizedTransactionIds: [id] }),
    );
    expect(res.status).toBe(200);
    const body = res.body;
    const all = [
      ...(body.perfectMatches ?? body.perfect_matches ?? []),
      ...(body.possibleMatches ?? body.possible_matches ?? []),
    ];
    expect(
      all.some(
        (m: any) =>
          (m.transactionType ?? m.transaction_type) === 'ManualJournal' &&
          m.amount === 38.25,
      ),
    ).toBe(true);
  });

  it('matches the payout to its bank deposit', async () => {
    const out = await inOrg(() => books.run());
    expect(out!.matched).toBe(1);
    const matched = await inOrg(() =>
      db()('matched_bank_transactions').where({
        reference_type: 'ManualJournal',
      }),
    );
    expect(matched).toHaveLength(1);
    // Matched once: the next run leaves it alone.
    expect((await inOrg(() => books.run()))!.matched).toBe(0);
  });

  it('agrees with Stripe to the cent', async () => {
    const res = await authed(api().get('/pulse-stripe/books'));
    expect(res.status).toBe(200);
    expect(res.body.check.matches).toBe(true);
    expect(res.body.check.balance).toMatchObject({
      stripe: 0,
      imported: 0,
      matches: true,
    });
    const revenue = res.body.check.rows.find((r: any) => r.role === 'revenue');
    expect(revenue).toMatchObject({ stripe: -50, books: -50, matches: true });

    fake.balanceOffset = 1;
    const off = await authed(api().get('/pulse-stripe/books'));
    expect(off.body.check.balance.matches).toBe(false);
    fake.balanceOffset = 0;
  });

  it('books a late Stripe fee into its day again', async () => {
    const created = Math.floor(Date.now() / 1000) - 86_400 * 6 + 60;
    fake.data.balance_transactions.unshift({
      id: 'txn_fee_late',
      object: 'balance_transaction',
      type: 'stripe_fee',
      reporting_category: 'fee',
      amount: -200,
      fee: 0,
      net: -200,
      currency: 'usd',
      status: 'available',
      source: null,
      created,
      available_on: created,
    } as any);
    const out = await inOrg(() => books.run());
    expect(out).toMatchObject({ created: 0, updated: 1 });
    const gl = await ledger();
    expect(gl[accounts.fees]).toBe(3.75);
    expect(gl[accounts.clearing]).toBe(-2); // what Stripe now holds: the fee taken after the payout
    const res = await authed(api().get('/pulse-stripe/books'));
    expect(res.body.check.matches).toBe(true);
    expect(res.body.check.balance).toMatchObject({ stripe: -2, matches: true });
  });
});

describe('Stripe disconnect', () => {
  it('marks the source when the app is removed in Stripe', async () => {
    const res = await sendEvent(
      fake.event(
        'evt_deauth',
        'account.application.deauthorized',
        { id: 'ca_test', object: 'application' },
        NOW_S + 70,
      ),
    );
    expect(res.status).toBe(200);
    const status = await authed(api().get('/pulse-stripe'));
    expect(status.body.source).toMatchObject({
      status: 'error',
      last_error: RECONNECT,
    });
  });

  it('deletes every Stripe row', async () => {
    const res = await authed(api().delete('/pulse-stripe'));
    expect(res.status).toBe(200);
    expect(res.body.connected).toBe(false);
    for (const spec of Object.values(TABLES))
      expect(await count(spec.table)).toBe(0);
    expect(await count('pulse_stripe_events')).toBe(0);
    // The booked journals stay: they are the company's books.
    expect(await count('pulse_stripe_bookings')).toBe(0);
    const journals = await inOrg(() =>
      db()('manual_journals').where('journal_type', 'Stripe').count({ n: '*' }),
    );
    expect(Number(journals[0].n)).toBeGreaterThan(0);
    expect(
      await PulseStripeAccount.query().where({ accountId: 'acct_fake1' }),
    ).toHaveLength(0);
  });
});

describe('Stripe connect (Stripe App)', () => {
  it('connects with the code Stripe sends back, in the browser that started', async () => {
    fake.reset();
    const start = await authed(api().post('/pulse-stripe/connect'));
    expect(start.status).toBe(200);
    const url = new URL(start.body.url);
    expect(url.searchParams.get('client_id')).toBe('ca_test_pulsearr');
    expect(url.searchParams.get('redirect_uri')).toMatch(
      /\/preferences\/stripe\/callback$/,
    );
    const state = url.searchParams.get('state')!;

    const wrong = await authed(api().post('/pulse-stripe/callback')).send({
      code: 'ac_good',
      state,
      nonce: 'another-browser',
    });
    expect(wrong.status).toBe(400);

    const res = await authed(api().post('/pulse-stripe/callback')).send({
      code: 'ac_good',
      state,
      nonce: start.body.nonce,
    });
    expect(res.status).toBe(200);
    expect(res.body.source).toMatchObject({
      kind: 'stripe_app',
      account_id: 'acct_fake1',
      status: 'importing',
    });
    sourceId = queued.find((q) => q.name === 'backfill')!.args[1];
  });

  it('refreshes a refused token once, even when two workers ask at the same time', async () => {
    const [a, b] = await Promise.all([
      inOrg(() => sources.refreshToken(sourceId, 'at_1')),
      inOrg(() => sources.refreshToken(sourceId, 'at_1')),
    ]);
    expect(a).toBe('at_2');
    expect(b).toBe('at_2');
    expect(fake.refreshes).toBe(1);

    // Stripe refuses the token mid-import: the client refreshes and goes on.
    fake.failNext({ when: (p) => p === '/v1/products', error: 401 });
    await inOrg(() => backfill.run(orgainzationId, sourceId, 'products'));
    expect(await count(TABLES.products.table)).toBe(1);
  });

  it('asks to reconnect when Stripe no longer accepts the refresh token', async () => {
    fake.grantDead = true;
    await inOrg(() =>
      db()('pulse_stripe_sources')
        .where({ id: sourceId })
        .update({ token_expires_at: new Date(Date.now() - 60_000) }),
    );
    await expect(
      inOrg(() => sources.refreshToken(sourceId, null)),
    ).rejects.toThrow(RECONNECT);
    const source = await inOrg(() => sources.load(sourceId));
    expect(source!.status).toBe('error');
    await authed(api().delete('/pulse-stripe'));
  });
});
