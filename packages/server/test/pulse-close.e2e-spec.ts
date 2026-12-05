// PulseARR B6: month-end close, end to end. A month long before the test company's other data (June 2019) and a bank
// account made for the test, so the checks see only what the test adds: unlabeled lines, a missing reconciliation, a
// missing receipt, a negative balance, Stripe Clearing and Deferred Revenue. When every check passes the month locks,
// nothing dated in it can be added, and it can be opened again.
import request = require('supertest');
import { ClsService } from 'nestjs-cls';
import { CreateUncategorizedTransactionService } from '../src/modules/BankingCategorize/commands/CreateUncategorizedTransaction.service';
import { PulseCloseService } from '../src/modules/PulseClose/services/PulseClose.service';
import { PulseRevRecPostService } from '../src/modules/PulseRevRec/services/PulseRevRecPost.service';
import { PulseStripeBooksService } from '../src/modules/PulseStripe/services/PulseStripeBooks.service';
import { TransactionsLockingService } from '../src/modules/TransactionsLocking/commands/CommandTransactionsLockingService';
import { TransactionsLockingGroup } from '../src/modules/TransactionsLocking/types/TransactionsLocking.types';
import {
  app,
  AuthorizationHeader,
  authenticatedUserId,
  orgainzationId,
} from './init-app-test';

type Obj = Record<string, any>;

const MONTH = '2019-06';
const OFFICE = 1020;
const SERVICE_INCOME = 1026;
const REF = 'close-test';

let cls: ClsService;
let close: PulseCloseService;
let createLine: CreateUncategorizedTransactionService;
let stripeBooks: PulseStripeBooksService;
let revrec: PulseRevRecPostService;
let locking: TransactionsLockingService;
let lockBefore: { enabled: boolean; lockToDate: string | null };
let bankId: number;
const ids: Record<string, number> = {};

const inOrg = <T>(fn: () => Promise<T>): Promise<T> =>
  cls.run(async () => {
    cls.set('organizationId', orgainzationId);
    cls.set('userId', authenticatedUserId);
    await cls.resolveProxyProviders();
    return fn();
  });

/** Raw rows, with column names in lower case. Writes give an empty list. */
const rows = (sql: string, args: unknown[] = []) =>
  inOrg(async () => {
    const out = (await (close as any).checks.knex().raw(sql, args))[0];
    return (Array.isArray(out) ? out : []).map((r: Obj) =>
      Object.fromEntries(
        Object.entries(r).map(([k, v]) => [k.toLowerCase(), v]),
      ),
    ) as Obj[];
  });

const api = () => request(app.getHttpServer());
const authed = (r: request.Test) =>
  r
    .set('organization-id', orgainzationId)
    .set('Authorization', AuthorizationHeader);

const state = async (month = MONTH) => {
  const res = await authed(api().get(`/pulse-close/${month}`));
  expect(res.status).toBe(200);
  return res.body as Obj;
};
const check = (s: Obj, id: string) =>
  (s.checks as Obj[]).find((c) => c.id === id)!;

const addLine = (description: string, amount: number, date: string) =>
  inOrg(async () => {
    const line = await createLine.create({
      date,
      accountId: bankId,
      amount,
      currencyCode: 'USD',
      description,
      referenceNo: REF,
    });
    return line.id as number;
  });

const categorize = async (
  lineId: number,
  date: string,
  accountId: number,
  type: string,
) => {
  const res = await authed(api().post('/banking/categorize')).send({
    uncategorized_transaction_ids: [lineId],
    date,
    credit_account_id: accountId,
    transaction_type: type,
  });
  expect(res.status).toBe(201);
  const [line] = await rows(
    'SELECT categorize_ref_id AS ref FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS WHERE id = ?',
    [lineId],
  );
  return Number(line.ref);
};

async function cleanUp() {
  const accounts = await rows(
    "SELECT id FROM ACCOUNTS WHERE name LIKE 'Close test bank%'",
  );
  for (const { id } of accounts) {
    const lines = await rows(
      'SELECT id, categorized FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS WHERE account_id = ?',
      [id],
    );
    await rows(
      "DELETE FROM DOCUMENT_LINKS WHERE model_ref = 'BankTransaction' AND model_id IN (SELECT CAST(c.id AS CHAR) FROM CASHFLOW_TRANSACTIONS c WHERE c.cashflow_account_id = ?)",
      [id],
    );
    for (const l of lines.filter((x) => x.categorized)) {
      const r = await authed(api().delete(`/banking/categorize/${l.id}`));
      if (r.status >= 300)
        console.log('uncategorize', r.status, JSON.stringify(r.body));
    }
    // Bank transactions left behind by an earlier run that stopped halfway.
    const left = await rows(
      'SELECT id FROM CASHFLOW_TRANSACTIONS WHERE cashflow_account_id = ?',
      [id],
    );
    for (const t of left) {
      const r = await authed(api().delete(`/banking/transactions/${t.id}`));
      if (r.status >= 300) console.log('tx', r.status, JSON.stringify(r.body));
    }
    await rows(
      'DELETE FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS WHERE account_id = ?',
      [id],
    );
    await rows('DELETE FROM BANK_RECONCILIATIONS WHERE account_id = ?', [id]);
    const d = await authed(api().delete(`/accounts/${id}`));
    if (d.status >= 300) console.log('acct', d.status, JSON.stringify(d.body));
  }
  await rows("DELETE FROM DOCUMENTS WHERE `key` LIKE 'close-test-%'");
  await rows('DELETE FROM PULSE_CLOSE_MONTHS WHERE month = ?', [MONTH]);
}

beforeAll(async () => {
  cls = app.get(ClsService);
  close = app.get(PulseCloseService, { strict: false });
  createLine = app.get(CreateUncategorizedTransactionService, {
    strict: false,
  });
  stripeBooks = app.get(PulseStripeBooksService, { strict: false });
  revrec = app.get(PulseRevRecPostService, { strict: false });
  locking = app.get(TransactionsLockingService, { strict: false });
  jest.spyOn(stripeBooks, 'clearingAt').mockResolvedValue(null);
  jest.spyOn(revrec, 'deferredAt').mockResolvedValue(null);
  lockBefore = await inOrg(() => close.lock());
  await cleanUp();
  const res = await authed(api().post('/accounts')).send({
    name: `Close test bank ${Date.now()}`,
    accountType: 'bank',
    code: `C${String(Date.now()).slice(-5)}`,
  });
  if (res.status !== 201) console.log(JSON.stringify(res.body));
  expect(res.status).toBe(201);
  bankId = res.body.id;
});

describe('PulseARR month-end close (e2e)', () => {
  it('lists the last 12 months and the month to close next', async () => {
    const res = await authed(api().get('/pulse-close'));
    expect(res.status).toBe(200);
    expect(res.body.months).toHaveLength(12);
    expect(res.body.months[0].month).toBe(res.body.today.slice(0, 7));
    expect(res.body.months[0].ended).toBe(false);
    expect(res.body).toHaveProperty('suggested');
    expect(res.body).toHaveProperty('lock.enabled');
  });

  it('refuses a month that is not a month', async () => {
    const res = await authed(api().get('/pulse-close/2019-13'));
    expect(res.status).toBe(400);
  });

  it('passes every check for an empty month', async () => {
    const s = await state();
    expect(s).toMatchObject({
      start: '2019-06-01',
      end: '2019-06-30',
      ended: true,
      locked: false,
      passed: true,
      can_lock: true,
    });
    expect(s.checks.map((c: Obj) => c.id)).toEqual([
      'unlabeled',
      'reconciled',
      'receipts',
      'stripe_clearing',
      'revenue_recognition',
      'balances',
    ]);
    expect(check(s, 'stripe_clearing').status).toBe('skip');
    expect(check(s, 'revenue_recognition').status).toBe('skip');
    expect(check(s, 'reconciled').status).toBe('skip');
  });

  it('fails while a bank line is not labeled, and will not lock', async () => {
    ids.spend = await addLine('OFFICE DEPOT #1234', -120, '2019-06-10');
    const s = await state();
    expect(check(s, 'unlabeled')).toMatchObject({ status: 'fail', count: 1 });
    expect(check(s, 'unlabeled').items[0]).toMatchObject({
      kind: 'bank_line',
      id: ids.spend,
      date: '2019-06-10',
      amount: -120,
      text: 'OFFICE DEPOT #1234',
    });
    expect(s.can_lock).toBe(false);
    const res = await authed(api().post(`/pulse-close/${MONTH}/lock`));
    expect(res.status).toBe(400);
  });

  it('after labeling: asks for a reconciliation, a receipt, and flags the negative bank balance', async () => {
    ids.spendTx = await categorize(
      ids.spend,
      '2019-06-10',
      OFFICE,
      'OtherExpense',
    );
    const s = await state();
    expect(check(s, 'unlabeled').status).toBe('pass');
    expect(check(s, 'reconciled')).toMatchObject({ status: 'fail', count: 1 });
    expect(check(s, 'reconciled').items[0]).toMatchObject({
      id: bankId,
      href: `/cashflow-accounts/${bankId}/reconciliations`,
    });
    expect(check(s, 'receipts')).toMatchObject({ status: 'fail', count: 1 });
    expect(check(s, 'receipts').items[0]).toMatchObject({
      kind: 'bank_transaction',
      id: ids.spendTx,
      model_ref: 'BankTransaction',
      amount: -120,
    });
    expect(check(s, 'balances')).toMatchObject({ status: 'fail', count: 1 });
    expect(check(s, 'balances').items[0]).toMatchObject({
      id: bankId,
      amount: -120,
    });
  });

  it('spending at $75 or less needs no receipt', async () => {
    ids.small = await addLine('COFFEE', -75, '2019-06-12');
    await categorize(ids.small, '2019-06-12', OFFICE, 'OtherExpense');
    const s = await state();
    expect(check(s, 'receipts').count).toBe(1);
  });

  it('passes the balance check once money comes in, and the receipt check once a file is attached', async () => {
    ids.deposit = await addLine('CLIENT PAYMENT', 500, '2019-06-20');
    await categorize(ids.deposit, '2019-06-20', SERVICE_INCOME, 'OtherIncome');
    await rows(
      "INSERT INTO DOCUMENTS (`key`, mime_type, size, origin_name, created_at) VALUES ('close-test-receipt', 'image/png', 10, 'receipt.png', NOW())",
    );
    const link = await authed(
      api().post('/attachments/close-test-receipt/link'),
    ).send({ model_ref: 'BankTransaction', model_id: ids.spendTx });
    expect(link.status).toBeLessThan(300);
    const s = await state();
    expect(check(s, 'balances').status).toBe('pass');
    expect(check(s, 'receipts').status).toBe('pass');
  });

  it('passes the reconciliation check once the account is reconciled through its last activity', async () => {
    await rows(
      "INSERT INTO BANK_RECONCILIATIONS (account_id, start_date, end_date, status, reconciled_at, created_at) VALUES (?, '2019-06-01', '2019-06-15', 'reconciled', NOW(), NOW())",
      [bankId],
    );
    expect(check(await state(), 'reconciled').status).toBe('fail');
    await rows(
      "INSERT INTO BANK_RECONCILIATIONS (account_id, start_date, end_date, status, created_at) VALUES (?, '2019-06-16', '2019-06-30', 'in_progress', NOW())",
      [bankId],
    );
    expect(check(await state(), 'reconciled').status).toBe('fail');
    await rows(
      "UPDATE BANK_RECONCILIATIONS SET status = 'reconciled', reconciled_at = NOW() WHERE account_id = ? AND end_date = '2019-06-30'",
      [bankId],
    );
    const s = await state();
    expect(check(s, 'reconciled').status).toBe('pass');
    expect(s.passed).toBe(true);
  });

  it('checks Stripe Clearing against what Stripe still held', async () => {
    const spy = jest.spyOn(stripeBooks, 'clearingAt');
    // The test bank holds 305.00 (500 in, 120 and 75 out): use it as the clearing account.
    const [{ bal }] = await rows(
      'SELECT SUM(debit) - SUM(credit) AS bal FROM ACCOUNTS_TRANSACTIONS WHERE account_id = ?',
      [bankId],
    );
    const held = Number(bal);
    expect(held).toBeCloseTo(305, 2);
    spy.mockResolvedValue({
      accountId: bankId,
      expected: held,
      currency: 'usd',
    });
    expect(check(await state(), 'stripe_clearing').status).toBe('pass');
    spy.mockResolvedValue({
      accountId: bankId,
      expected: held - 12.5,
      currency: 'usd',
    });
    const s = await state();
    expect(check(s, 'stripe_clearing')).toMatchObject({
      status: 'fail',
      count: 1,
    });
    expect(check(s, 'stripe_clearing').summary).toContain('$12.50 too much');
    expect(s.can_lock).toBe(false);
    spy.mockResolvedValue(null);
  });

  it('checks Deferred Revenue against what customers were owed', async () => {
    const spy = jest.spyOn(revrec, 'deferredAt');
    // Deferred Revenue is a credit balance; the test bank's debit balance of 305 reads as -305 here.
    spy.mockResolvedValue({
      accountId: bankId,
      owed: -305,
      startMonth: '2019-01',
    });
    expect(check(await state(), 'revenue_recognition').status).toBe('pass');
    spy.mockResolvedValue({
      accountId: bankId,
      owed: 100,
      startMonth: '2019-01',
    });
    const s = await state();
    expect(check(s, 'revenue_recognition').status).toBe('fail');
    expect(check(s, 'revenue_recognition').summary).toContain(
      'Run revenue recognition',
    );
    // Months before the books start are skipped.
    spy.mockResolvedValue({
      accountId: bankId,
      owed: 100,
      startMonth: '2020-01',
    });
    expect(check(await state(), 'revenue_recognition').status).toBe('skip');
    spy.mockResolvedValue(null);
  });

  it('locks the month in one click, and nothing dated in it can be added', async () => {
    const res = await authed(api().post(`/pulse-close/${MONTH}/lock`));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      locked: true,
      can_lock: false,
      can_reopen: true,
      lock: { enabled: true, lock_to_date: '2019-06-30' },
    });
    expect(res.body.closed_at).toBeTruthy();
    const [row] = await rows(
      'SELECT status, prev_lock_to FROM PULSE_CLOSE_MONTHS WHERE month = ?',
      [MONTH],
    );
    expect(row.status).toBe('closed');

    const line = await addLine('LATE FEE', -10, '2019-06-25');
    const blocked = await authed(api().post('/banking/categorize')).send({
      uncategorized_transaction_ids: [line],
      date: '2019-06-25',
      credit_account_id: OFFICE,
      transaction_type: 'OtherExpense',
    });
    expect(blocked.status).toBe(400);
    await rows('DELETE FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS WHERE id = ?', [
      line,
    ]);

    // Undoing a label in a locked month is refused, and the line stays labeled.
    const undo = await authed(api().delete(`/banking/categorize/${ids.small}`));
    expect(undo.status).toBe(400);
    const [small] = await rows(
      'SELECT categorized FROM UNCATEGORIZED_CASHFLOW_TRANSACTIONS WHERE id = ?',
      [ids.small],
    );
    expect(small.categorized).toBe(1);

    const again = await authed(api().post(`/pulse-close/${MONTH}/lock`));
    expect(again.status).toBe(400);
  });

  it('shows the month as locked in the list, and starts the next close after it', async () => {
    const res = await authed(api().get('/pulse-close'));
    expect(res.body.lock).toMatchObject({
      enabled: true,
      lock_to_date: '2019-06-30',
    });
    const july = await state('2019-07');
    expect(july).toMatchObject({ start: '2019-07-01', locked: false });
    const may = await state('2019-05');
    expect(may).toMatchObject({ locked: true, can_reopen: false });
    const reopenMay = await authed(api().post('/pulse-close/2019-05/reopen'));
    expect(reopenMay.status).toBe(400);
  });

  it('opens the month again: the lock goes back to where it was', async () => {
    const res = await authed(api().post(`/pulse-close/${MONTH}/reopen`));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ locked: false, can_lock: true });
    expect(res.body.lock.lock_to_date).toBeNull();
    const [row] = await rows(
      'SELECT status, reopened_at FROM PULSE_CLOSE_MONTHS WHERE month = ?',
      [MONTH],
    );
    expect(row.status).toBe('reopened');
    expect(row.reopened_at).toBeTruthy();
  });

  it('a month closed after an older lock goes back to that lock when opened again', async () => {
    await inOrg(() =>
      locking.commandTransactionsLocking(TransactionsLockingGroup.All, {
        module: TransactionsLockingGroup.All,
        lockToDate: '2019-03-31T12:00:00Z' as unknown as Date,
        reason: 'test',
      }),
    );
    const s = await state();
    expect(s.start).toBe('2019-04-01');
    const locked = await authed(api().post(`/pulse-close/${MONTH}/lock`));
    expect(locked.status).toBe(200);
    const reopened = await authed(api().post(`/pulse-close/${MONTH}/reopen`));
    expect(reopened.status).toBe(200);
    expect(reopened.body.lock).toMatchObject({
      enabled: true,
      lock_to_date: '2019-03-31',
    });
  });

  // Inside the describe block: the app is still running here (the top-level afterAll in init-app-test closes it).
  afterAll(async () => {
    // Put the lock back the way it was.
    await inOrg(async () => {
      if (lockBefore.lockToDate)
        await locking.commandTransactionsLocking(TransactionsLockingGroup.All, {
          module: TransactionsLockingGroup.All,
          lockToDate: `${lockBefore.lockToDate}T12:00:00Z` as unknown as Date,
          reason: 'restored after test',
        });
      else
        await locking.cancelTransactionLocking(TransactionsLockingGroup.All, {
          reason: 'restored after test',
        });
    });
    await cleanUp();
    jest.restoreAllMocks();
  });
});
