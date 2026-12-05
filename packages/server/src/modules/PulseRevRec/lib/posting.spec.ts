// PulseARR B4: the monthly journals and the Stripe mapper.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lastDay, planPostings, postingLines } from './posting';
import { schedule } from './schedule';
import { toRevInput } from './stripe';

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(
      join(
        __dirname,
        '..',
        '..',
        '..',
        '..',
        'test',
        'fixtures',
        'pulse-revrec',
        `${name}.json`,
      ),
      'utf8',
    ),
  );

test('last day of a month, leap years included', () => {
  expect(lastDay('2026-02')).toBe('2026-02-28');
  expect(lastDay('2028-02')).toBe('2028-02-29');
  expect(lastDay('2026-12')).toBe('2026-12-31');
});

describe('planPostings (downgrade with credit)', () => {
  const months = schedule(fixture('downgrade_with_credit').input).months;

  test('each month moves the change in what is owed', () => {
    const p = planPostings(months, '2026-01', '2026-08');
    expect(p.map((x) => [x.key, x.date, x.amount])).toEqual([
      ['month:2026-01', '2026-01-31', 220000],
      ['month:2026-02', '2026-02-28', -20000],
      ['month:2026-03', '2026-03-31', -20000],
      ['month:2026-04', '2026-04-30', -20000],
      ['month:2026-05', '2026-05-31', -20000],
      ['month:2026-06', '2026-06-30', -20000],
      // July: deferred falls to 500 but the 600 credit is still owed: 1,100 owed, 100 earned.
      ['month:2026-07', '2026-07-31', -10000],
      ['month:2026-08', '2026-08-31', -10000],
    ]);
  });

  test('a later start brings in what was owed before it', () => {
    const p = planPostings(months, '2026-07', '2026-07');
    expect(p.map((x) => [x.key, x.date, x.amount])).toEqual([
      ['opening', '2026-06-30', 120000],
      ['month:2026-07', '2026-07-31', -10000],
    ]);
  });

  test('the renewal month: $600 paid, $1,100 more deferred, $600 credit used', () => {
    const p = planPostings(months, '2027-01', '2027-01');
    expect(p.find((x) => x.key === 'month:2027-01')?.amount).toBe(50000);
  });

  test('journal lines: owed more is a debit to revenue', () => {
    const accounts = { revenue: 1, deferred: 2, opening: 3 };
    const major = (c: number) => c / 100;
    const [more] = planPostings(months, '2026-01', '2026-01');
    expect(postingLines(more, accounts, major)).toEqual([
      expect.objectContaining({ accountId: 1, debit: 2200, credit: 0 }),
      expect.objectContaining({ accountId: 2, debit: 0, credit: 2200 }),
    ]);
    const less = planPostings(months, '2026-02', '2026-02')[1];
    expect(postingLines(less, accounts, major)).toEqual([
      expect.objectContaining({ accountId: 1, debit: 0, credit: 200 }),
      expect.objectContaining({ accountId: 2, debit: 200, credit: 0 }),
    ]);
    const opening = planPostings(months, '2026-02', '2026-02')[0];
    expect(postingLines(opening, accounts, major)[0]).toEqual(
      expect.objectContaining({ accountId: 3, debit: 2200 }),
    );
  });
});

describe('toRevInput', () => {
  const rows = {
    invoices: [
      {
        id: 'in_paid',
        customer_id: 'cus_1',
        status: 'paid',
        currency: 'usd',
        paid_at: '2026-01-01 03:00:00',
        finalized_at: '2026-01-01 02:59:00',
        total: 11000,
        raw: { total_excluding_tax: 10000, ending_balance: -500 },
      },
      {
        id: 'in_open',
        customer_id: 'cus_1',
        status: 'open',
        currency: 'usd',
        paid_at: null,
        finalized_at: '2026-02-01 00:00:00',
        total: 10000,
        raw: {},
      },
      {
        id: 'in_eur',
        customer_id: 'cus_1',
        status: 'paid',
        currency: 'eur',
        paid_at: '2026-02-01 12:00:00',
        finalized_at: null,
        total: 10000,
        raw: {},
      },
    ],
    lines: [
      {
        invoice_id: 'in_paid',
        id: 'il_1',
        subscription_id: 'sub_1',
        amount: 12000,
        discount_amount: 2000,
        currency: 'usd',
        period_start: '2026-01-01 03:00:00',
        period_end: '2027-01-01 03:00:00',
      },
      {
        invoice_id: 'in_open',
        id: 'il_2',
        subscription_id: 'sub_1',
        amount: 10000,
        discount_amount: 0,
        currency: 'usd',
        period_start: null,
        period_end: null,
      },
    ],
    refunds: [
      {
        id: 're_1',
        invoice_id: 'in_paid',
        amount: 5500,
        status: 'succeeded',
        created: '2026-03-01 15:00:00',
      },
      {
        id: 're_failed',
        invoice_id: 'in_paid',
        amount: 100,
        status: 'failed',
        created: '2026-03-02 15:00:00',
      },
    ],
    subscriptions: [{ id: 'sub_1', ended_at: '2026-06-01 03:00:00' }],
  };
  const input = toRevInput(rows, {
    currency: 'USD',
    timeZone: 'America/New_York',
  });

  test('counts only paid invoices in the books currency, net of discounts', () => {
    expect(input.invoices).toEqual([
      {
        id: 'in_paid',
        customerId: 'cus_1',
        paidDay: '2025-12-31',
        endingBalance: -500,
        lines: [
          {
            id: 'il_1',
            subscriptionId: 'sub_1',
            amount: 10000,
            start: '2026-01-01',
            end: '2027-01-01',
          },
        ],
      },
    ]);
  });

  test('takes the tax share out of refunds and skips failed ones', () => {
    expect(input.refunds).toEqual([
      { id: 're_1', invoiceId: 'in_paid', day: '2026-03-01', amount: 5000 },
    ]);
  });

  test('ends a subscription on its UTC day', () => {
    expect(input.ends).toEqual([
      { subscriptionId: 'sub_1', day: '2026-06-01' },
    ]);
  });
});
