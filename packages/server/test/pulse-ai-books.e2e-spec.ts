// PulseARR B5: AI bookkeeping, end to end, with a stand-in for Claude (the real prompt and answer checks run; only the
// call to Claude is replaced). Bank rules run first; lines at or above the bar are labeled on their own; lines below it
// wait for review and are never posted; labeled lines can be undone; lines labeled from the normal bank screen update
// the review list; two corrections of the same kind of line offer a bank rule.
import request = require('supertest');
import { ClsService } from 'nestjs-cls';
import { CreateUncategorizedTransactionService } from '../src/modules/BankingCategorize/commands/CreateUncategorizedTransaction.service';
import { UncategorizeBankTransactionService } from '../src/modules/BankingCategorize/commands/UncategorizeBankTransaction.service';
import { RecognizeTranasctionsService } from '../src/modules/BankingTranasctionsRegonize/commands/RecognizeTranasctions.service';
import { DeleteBankRuleService } from '../src/modules/BankRules/commands/DeleteBankRule.service';
import { LabelCall, LabelModel } from '../src/modules/PulseAiBooks/lib/claude';
import { PulseAiBooksLabelService } from '../src/modules/PulseAiBooks/services/PulseAiBooksLabel.service';
import { PulseAiBooksQueueService } from '../src/modules/PulseAiBooks/services/PulseAiBooksQueue.service';
import { PulseAiBooksStoreService } from '../src/modules/PulseAiBooks/services/PulseAiBooksStore.service';
import { PulseAiLabelModelService } from '../src/modules/PulseAiBooks/services/PulseAiLabelModel.service';
import {
  app,
  AuthorizationHeader,
  authenticatedUserId,
  orgainzationId,
} from './init-app-test';

type Obj = Record<string, any>;

const BANK = 1000;
const OFFICE = 1020;
const RENT = 1021;
const OTHER_EXPENSES = 1018;
const SERVICE_INCOME = 1026;
const PRODUCT_INCOME = 1025;
const REF = 'aib-test';

let cls: ClsService;
let store: PulseAiBooksStoreService;
let labeler: PulseAiBooksLabelService;
let recognize: RecognizeTranasctionsService;
let createLine: CreateUncategorizedTransactionService;
let uncategorize: UncategorizeBankTransactionService;
let deleteRule: DeleteBankRuleService;
const queued: string[] = [];

const inOrg = <T>(fn: () => Promise<T>): Promise<T> =>
  cls.run(async () => {
    cls.set('organizationId', orgainzationId);
    cls.set('userId', authenticatedUserId);
    await cls.resolveProxyProviders();
    return fn();
  });

/** Raw rows, with column names in lower case (the app's knex makes them upper case). */
const rows = (sql: string, args: unknown[] = []) =>
  inOrg(async () =>
    ((await store.knex().raw(sql, args))[0] as Obj[]).map((r) =>
      Object.fromEntries(
        Object.entries(r).map(([k, v]) => [k.toLowerCase(), v]),
      ),
    ),
  );

const api = () => request(app.getHttpServer());
const authed = (r: request.Test) =>
  r
    .set('organization-id', orgainzationId)
    .set('Authorization', AuthorizationHeader);

// ---------- the stand-in for Claude ----------

/** What the stand-in says for lines whose description contains the text. */
const ANSWERS: [string, number, number, string][] = [
  ['BLUE BOTTLE', OFFICE, 0.95, 'Blue Bottle Coffee'],
  ['STRIPE TRANSFER', SERVICE_INCOME, 0.99, 'Stripe'],
  ['STAPLES', OFFICE, 0.6, 'Staples'],
  ['GITHUB', OTHER_EXPENSES, 0.7, 'GitHub'],
  // Money out to an income account: the answer check drops it.
  ['WEIRD SHOP', PRODUCT_INCOME, 0.99, 'Weird Shop'],
  ['LANDLORD', RENT, 0.99, 'Landlord'],
  ['ZOOM', OFFICE, 0.8, 'Zoom'],
];

const seen: string[] = [];
let failNext = false;

const standIn: LabelModel = {
  name: 'stand-in',
  async label(system: string, user: string): Promise<LabelCall> {
    if (failNext) {
      failNext = false;
      throw new Error('Claude is busy.');
    }
    const lines = user.split('\n').slice(1);
    const labels = lines.map((row) => {
      const [n, , , , , , description] = row.split(' | ');
      seen.push(description);
      const hit = ANSWERS.find(([text]) => description?.includes(text));
      return hit
        ? {
            line: Number(n),
            account_id: hit[1],
            vendor: hit[3],
            confidence: hit[2],
          }
        : { line: Number(n), account_id: OFFICE, vendor: '', confidence: 0.1 };
    });
    expect(system).toContain('Chart of accounts');
    return {
      json: { labels },
      usage: { input: 1000, output: 100, cacheRead: 0, cacheWrite: 1000 },
    };
  },
};

// ---------- helpers ----------

const addLine = (description: string, amount: number, date = '2026-11-10') =>
  inOrg(async () => {
    const line = await createLine.create({
      date,
      accountId: BANK,
      amount,
      currencyCode: 'USD',
      description,
      referenceNo: REF,
    });
    return line.id as number;
  });

const suggestion = async (id: number) =>
  (
    await rows(
      'SELECT * FROM PULSE_AI_SUGGESTIONS WHERE uncategorized_transaction_id = ?',
      [id],
    )
  )[0];

const line = async (id: number) =>
  (
    await rows(
      'SELECT * FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS WHERE id = ?',
      [id],
    )
  )[0];

const creditAccountOf = async (lineId: number) =>
  (
    await rows(
      `SELECT c.credit_account_id AS a FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS u
       JOIN CASHFLOW_TRANSACTIONS c ON c.id = u.categorize_ref_id WHERE u.id = ?`,
      [lineId],
    )
  )[0]?.a;

/** Put the books back: undo our lines (deleting their bank transactions), delete them, our rules and our tables. */
const cleanUp = () =>
  inOrg(async () => {
    const k = store.knex();
    const mine = (
      await k.raw(
        'SELECT id, categorized FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS WHERE reference_no = ?',
        [REF],
      )
    )[0] as Obj[];
    for (const l of mine)
      if (l.categorized) await uncategorize.uncategorize(l.id);
    const rules = (
      await k.raw(
        "SELECT id FROM BANK_RULES WHERE name LIKE '%(PulseARR)' OR name = 'AIB landlord'",
      )
    )[0] as Obj[];
    for (const r of rules) {
      const recognized = k('recognizedBankTransactions')
        .select('id')
        .where('bankRuleId', r.id);
      await k('uncategorizedCashflowTransactions')
        .whereIn('recognizedTransactionId', recognized)
        .update({ recognizedTransactionId: null });
      await k('recognizedBankTransactions').where('bankRuleId', r.id).delete();
      await deleteRule.deleteBankRule(r.id);
    }
    if (mine.length) {
      const ids = mine.map((l) => l.id);
      await k('recognizedBankTransactions')
        .whereIn('uncategorizedTransactionId', ids)
        .delete();
      await k('uncategorizedCashflowTransactions').whereIn('id', ids).delete();
    }
    for (const t of [
      'pulseAiSuggestions',
      'pulseAiRuleOffers',
      'pulseAiRuns',
      'pulseAiBooksSettings',
    ])
      await k(t).delete();
  });

const run = () => inOrg(() => labeler.run());

beforeAll(async () => {
  cls = app.get(ClsService);
  store = app.get(PulseAiBooksStoreService, { strict: false });
  labeler = app.get(PulseAiBooksLabelService, { strict: false });
  recognize = app.get(RecognizeTranasctionsService, { strict: false });
  createLine = app.get(CreateUncategorizedTransactionService, {
    strict: false,
  });
  uncategorize = app.get(UncategorizeBankTransactionService, {
    strict: false,
  });
  deleteRule = app.get(DeleteBankRuleService, { strict: false });
  const models = app.get(PulseAiLabelModelService, { strict: false });
  jest.spyOn(models, 'get').mockReturnValue(standIn);
  jest.spyOn(models, 'ready').mockReturnValue(true);
  const q = app.get(PulseAiBooksQueueService, { strict: false });
  jest.spyOn(q, 'label').mockImplementation((async (org: string) => {
    queued.push(org);
  }) as any);
  await cleanUp();
});

const ids: Record<string, number> = {};

describe('PulseARR AI bookkeeping (e2e)', () => {
  it('does nothing while it is off', async () => {
    ids.blue = await addLine('SQ *BLUE BOTTLE 4521 SAN FRANCISCO CA', -4.5);
    expect(queued).toEqual([]);
    expect(await run()).toMatchObject({ skipped: 'off' });
    expect(await suggestion(ids.blue)).toBeUndefined();
  });

  it('turns on, with the bar at 90%', async () => {
    const res = await authed(api().post('/pulse-ai-books/settings')).send({
      enabled: true,
      auto_label: true,
      threshold: 0.9,
    });
    expect(res.status).toBe(200);
    expect(res.body.settings).toMatchObject({
      enabled: true,
      auto_label: true,
      threshold: 0.9,
    });
    expect(res.body.ready).toBe(true);
    expect(queued).toEqual([orgainzationId]);
    const bad = await authed(api().post('/pulse-ai-books/settings')).send({
      threshold: 0.2,
    });
    expect(bad.status).toBe(400);
  });

  it('queues a run when a bank line comes in', async () => {
    queued.length = 0;
    ids.stripe = await addLine('STRIPE TRANSFER ST-8F2K1', 1250);
    expect(queued).toEqual([orgainzationId]);
  });

  it('runs the bank rules first, then labels what they miss', async () => {
    const rule = await authed(api().post('/banking/rules')).send({
      name: 'AIB landlord',
      order: 1,
      apply_if_transaction_type: 'withdrawal',
      conditions_type: 'and',
      conditions: [
        { field: 'description', comparator: 'contains', value: 'landlord' },
      ],
      assign_category: 'other_expense',
      assign_account_id: RENT,
    });
    expect(rule.status).toBe(201);
    ids.rent = await addLine('ACH DEBIT LANDLORD LLC RENT NOV', -2400);
    ids.staples = await addLine('STAPLES 00123 OAKLAND CA', -38.2);
    ids.weird = await addLine('WEIRD SHOP 77', -12);
    ids.gh1 = await addLine('GITHUB INC GITHUB.COM CA', -49, '2026-11-01');
    ids.gh2 = await addLine('GITHUB INC GITHUB.COM CA', -49, '2026-11-02');
    ids.gh3 = await addLine('GITHUB INC GITHUB.COM CA', -49, '2026-11-03');

    const r = await run();
    expect(r.failed).toBe(0);
    expect(r.auto).toBeGreaterThanOrEqual(2);

    // The rule's line never went to Claude.
    expect(seen.some((d) => d.includes('LANDLORD'))).toBe(false);
    expect(await suggestion(ids.rent)).toBeUndefined();
    expect((await line(ids.rent)).recognized_transaction_id).not.toBeNull();
  });

  it('labels lines at or above the bar on their own', async () => {
    const blue = await suggestion(ids.blue);
    expect(blue).toMatchObject({
      status: 'auto',
      account_id: OFFICE,
      vendor: 'Blue Bottle Coffee',
    });
    expect(Number(blue.confidence)).toBe(0.95);
    expect(await creditAccountOf(ids.blue)).toBe(OFFICE);
    expect(await creditAccountOf(ids.stripe)).toBe(SERVICE_INCOME);
    expect((await suggestion(ids.stripe)).transaction_type).toBe('OtherIncome');
  });

  it('never posts a line below the bar', async () => {
    for (const id of [ids.staples, ids.weird, ids.gh1, ids.gh2, ids.gh3]) {
      expect((await suggestion(id)).status).toBe('review');
      expect((await line(id)).categorized).toBe(0);
    }
    const posted = await rows(
      `SELECT COUNT(*) AS n FROM PULSE_AI_SUGGESTIONS s
       JOIN UNCATEGORIZED_CASHFLOW_TRANSACTIONS u ON u.id = s.uncategorized_transaction_id
       WHERE u.categorized = 1 AND s.status = 'auto' AND s.confidence < 0.9`,
    );
    expect(Number(posted[0].n)).toBe(0);
  });

  it('drops an account the line cannot go to', async () => {
    const w = await suggestion(ids.weird);
    expect(w.account_id).toBeNull();
    expect(Number(w.confidence)).toBe(0);
    expect(w.note).toMatch(/does not fit/);
  });

  it('shows the review list, most sure first', async () => {
    const res = await authed(api().get('/pulse-ai-books/review'));
    expect(res.status).toBe(200);
    const mine = res.body.lines.filter((l: Obj) =>
      [ids.staples, ids.weird, ids.gh1, ids.gh2, ids.gh3].includes(l.id),
    );
    expect(mine).toHaveLength(5);
    expect(mine[0]).toMatchObject({
      account: { id: OTHER_EXPENSES },
      vendor: 'GitHub',
      bank_account: { id: BANK },
    });
    expect(mine[mine.length - 1]).toMatchObject({
      id: ids.weird,
      account: null,
    });
    expect(res.body.lines.some((l: Obj) => l.id === ids.blue)).toBe(false);
  });

  it('undoes a line labeled on its own: it goes back to the review list', async () => {
    const res = await authed(
      api().post(`/pulse-ai-books/lines/${ids.blue}/undo`),
    );
    expect(res.status).toBe(200);
    expect((await line(ids.blue)).categorized).toBe(0);
    expect(await suggestion(ids.blue)).toMatchObject({
      status: 'undone',
      cashflow_transaction_id: null,
    });
    const list = await authed(api().get('/pulse-ai-books/review'));
    expect(list.body.lines.some((l: Obj) => l.id === ids.blue)).toBe(true);
  });

  it('accepts suggestions', async () => {
    const res = await authed(api().post('/pulse-ai-books/accept')).send({
      ids: [ids.blue, ids.weird],
    });
    expect(res.status).toBe(200);
    expect(res.body.results).toEqual([
      { id: ids.blue, ok: true },
      { id: ids.weird, ok: false, error: 'There is no suggestion to accept.' },
    ]);
    expect(await suggestion(ids.blue)).toMatchObject({
      status: 'accepted',
      final_account_id: OFFICE,
    });
    expect(await creditAccountOf(ids.blue)).toBe(OFFICE);
  });

  it('refuses an account that does not fit the line', async () => {
    const res = await authed(
      api().post(`/pulse-ai-books/lines/${ids.weird}/label`),
    ).send({ account_id: SERVICE_INCOME });
    expect(res.status).toBe(400);
    expect((await line(ids.weird)).categorized).toBe(0);
  });

  it('offers a bank rule after the same kind of line is corrected twice', async () => {
    const first = await authed(
      api().post(`/pulse-ai-books/lines/${ids.gh1}/label`),
    ).send({ account_id: OFFICE });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ status: 'corrected', offer: false });
    expect(await creditAccountOf(ids.gh1)).toBe(OFFICE);

    const second = await authed(
      api().post(`/pulse-ai-books/lines/${ids.gh2}/label`),
    ).send({ account_id: OFFICE });
    expect(second.body).toMatchObject({ status: 'corrected', offer: true });

    const offers = await authed(api().get('/pulse-ai-books/rule-offers'));
    expect(offers.body.offers).toEqual([
      expect.objectContaining({
        line_key: 'github inc',
        direction: 'out',
        account: { id: OFFICE, name: 'Office expenses' },
        vendor: 'GitHub',
        examples: 2,
      }),
    ]);
    ids.offer = offers.body.offers[0].id;
  });

  it('makes the bank rule, which picks up the third line', async () => {
    const res = await authed(
      api().post(`/pulse-ai-books/rule-offers/${ids.offer}/accept`),
    );
    expect(res.status).toBe(200);
    const [rule] = await rows('SELECT * FROM BANK_RULES WHERE id = ?', [
      res.body.bank_rule_id,
    ]);
    expect(rule).toMatchObject({
      apply_if_transaction_type: 'withdrawal',
      assign_category: 'other_expense',
      assign_account_id: OFFICE,
      assign_payee: 'GitHub',
    });
    await inOrg(() => recognize.recognizeTransactions());
    expect((await line(ids.gh3)).recognized_transaction_id).not.toBeNull();
    const list = await authed(api().get('/pulse-ai-books/review'));
    expect(list.body.lines.some((l: Obj) => l.id === ids.gh3)).toBe(false);
    const again = await authed(
      api().post(`/pulse-ai-books/rule-offers/${ids.offer}/accept`),
    );
    expect(again.status).toBe(400);
  });

  it('notes lines labeled from the normal bank screen, and lines undone there', async () => {
    const res = await authed(api().post('/banking/categorize')).send({
      uncategorized_transaction_ids: [ids.staples],
      date: '2026-11-10',
      credit_account_id: RENT,
      transaction_type: 'OtherExpense',
    });
    expect(res.status).toBe(201);
    expect(await suggestion(ids.staples)).toMatchObject({
      status: 'corrected',
      final_account_id: RENT,
    });
    const undo = await authed(
      api().delete(`/banking/categorize/${ids.staples}`),
    );
    expect(undo.status).toBe(200);
    expect(await suggestion(ids.staples)).toMatchObject({
      status: 'undone',
      final_account_id: null,
    });
  });

  it('keeps lines for review when labeling on its own is off', async () => {
    await authed(api().post('/pulse-ai-books/settings')).send({
      auto_label: false,
    });
    ids.zoom = await addLine('ZOOM.US 888-799-9666', -15.99);
    await run();
    expect(await suggestion(ids.zoom)).toMatchObject({ status: 'review' });
    expect((await line(ids.zoom)).categorized).toBe(0);
  });

  it('tries again when Claude cannot be asked', async () => {
    ids.later = await addLine('ZOOM.US 888-799-9666 DEC', -15.99);
    failNext = true;
    const r = await run();
    expect(r.failed).toBe(1);
    expect(await suggestion(ids.later)).toMatchObject({
      status: 'failed',
      attempts: 1,
      error: 'Claude is busy.',
    });
    await run();
    expect(await suggestion(ids.later)).toMatchObject({
      status: 'review',
      attempts: 2,
    });
  });

  it('shows the settings, counts and last run', async () => {
    const res = await authed(api().get('/pulse-ai-books'));
    expect(res.status).toBe(200);
    expect(res.body.settings).toMatchObject({
      enabled: true,
      auto_label: false,
    });
    expect(res.body.counts.auto).toBeGreaterThanOrEqual(1);
    expect(res.body.counts.accepted).toBeGreaterThanOrEqual(1);
    expect(res.body.counts.corrected).toBeGreaterThanOrEqual(2);
    expect(res.body.last_run).toMatchObject({ model: 'stand-in', failed: 0 });
    const labeled = await authed(api().get('/pulse-ai-books/labeled'));
    expect(labeled.body.lines.some((l: Obj) => l.id === ids.stripe)).toBe(true);
  });

  it('uses past labels: a kind of line labeled the same way twice is labeled on its own', async () => {
    await authed(api().post('/pulse-ai-books/accept')).send({
      ids: [ids.zoom, ids.later],
    });
    await authed(api().post('/pulse-ai-books/settings')).send({
      auto_label: true,
    });
    // The stand-in says 0.8 for Zoom, below the bar; two past labels to the same account raise it.
    ids.zoom3 = await addLine('ZOOM.US 888-799-9666 JAN', -15.99);
    await run();
    const s = await suggestion(ids.zoom3);
    expect(s).toMatchObject({ status: 'auto', account_id: OFFICE });
    expect(Number(s.model_confidence)).toBe(0.8);
    expect(Number(s.confidence)).toBe(0.97);
    expect(s.note).toMatch(/same way 2 times/);
    expect(await creditAccountOf(ids.zoom3)).toBe(OFFICE);
  });

  describe('Cleaning up', () => {
    // Here, before the app closes: undoing a line deletes its ledger entries through the app's events.
    afterAll(async () => {
      await cleanUp();
    });
    it('cleans up', () => expect(true).toBe(true));
  });
});
