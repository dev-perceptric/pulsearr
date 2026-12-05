// PulseARR B2: the booking rules (lib/books.ts). No database.
import { strict as assert } from 'node:assert';
import {
  BookBt,
  dayIn,
  describeCounts,
  journalHash,
  journalLines,
  planJournals,
  roleOf,
  toMajor,
} from './books';

const bt = (o: Partial<BookBt> & Pick<BookBt, 'id' | 'type'>): BookBt => ({
  reportingCategory: o.type,
  amount: 0,
  fee: 0,
  net: 0,
  currency: 'usd',
  created: '2026-11-02 15:00:00',
  ...o,
});

const ACCOUNTS = {
  clearing: 1,
  revenue: 2,
  refunds: 3,
  disputes: 4,
  fees: 5,
  other: 6,
  payout: 7,
};

const sumDebit = (lines: { debit: number; credit: number }[]) =>
  Math.round(lines.reduce((s, l) => s + l.debit - l.credit, 0) * 100);

describe('PulseStripe books', () => {
  it('sorts balance transactions into roles', () => {
    assert.equal(
      roleOf({ type: 'charge', reportingCategory: 'charge' }),
      'revenue',
    );
    assert.equal(
      roleOf({ type: 'payment', reportingCategory: 'charge' }),
      'revenue',
    );
    assert.equal(
      roleOf({ type: 'refund', reportingCategory: 'refund' }),
      'refunds',
    );
    assert.equal(
      roleOf({ type: 'adjustment', reportingCategory: 'dispute' }),
      'disputes',
    );
    assert.equal(
      roleOf({ type: 'stripe_fee', reportingCategory: 'fee' }),
      'fees',
    );
    assert.equal(
      roleOf({ type: 'payout', reportingCategory: 'payout' }),
      'payout',
    );
    assert.equal(
      roleOf({ type: 'payout_failure', reportingCategory: 'payout_reversal' }),
      'payout',
    );
    assert.equal(
      roleOf({ type: 'topup', reportingCategory: 'topup' }),
      'other',
    );
  });

  it('turns cents into dollars, and knows yen has none', () => {
    assert.equal(toMajor(4825, 'usd'), 48.25);
    assert.equal(toMajor(-1000, 'USD'), -10);
    assert.equal(toMajor(500, 'jpy'), 500);
    assert.equal(toMajor(1234, 'kwd'), 1.234);
  });

  it('dates activity in the company time zone', () => {
    assert.equal(dayIn('2026-11-02 03:00:00', 'UTC'), '2026-11-02');
    assert.equal(
      dayIn('2026-11-02 03:00:00', 'America/New_York'),
      '2026-11-01',
    );
    assert.equal(dayIn('2026-11-02 03:00:00', 'Not/AZone'), '2026-11-02');
  });

  it('books a charge, a refund and a payout so Stripe clearing ends at zero', () => {
    const plan = planJournals(
      [
        bt({
          id: 'txn_charge1',
          type: 'charge',
          amount: 5000,
          fee: 175,
          net: 4825,
        }),
        bt({
          id: 'txn_refund1',
          type: 'refund',
          amount: -1000,
          net: -1000,
          created: '2026-11-02 18:00:00',
        }),
        bt({
          id: 'txn_payout1',
          type: 'payout',
          amount: -3825,
          net: -3825,
          created: '2026-11-03 01:00:00',
          arrivalDate: '2026-11-05 00:00:00',
          sourceRef: 'po_1',
        }),
      ],
      'UTC',
    );
    assert.deepEqual(
      plan.map((j) => [j.key, j.kind, j.date]),
      [
        ['day:2026-11-02:usd', 'day', '2026-11-02'],
        ['payout:txn_payout1', 'payout', '2026-11-05'],
      ],
    );
    const day = journalLines(plan[0], ACCOUNTS);
    const byAccount = Object.fromEntries(
      day.map((l) => [l.accountId, [l.debit, l.credit]]),
    );
    assert.deepEqual(byAccount, {
      1: [38.25, 0],
      2: [0, 50],
      3: [10, 0],
      5: [1.75, 0],
    });
    assert.equal(sumDebit(day), 0);
    const payout = journalLines(plan[1], ACCOUNTS);
    assert.deepEqual(
      payout.map((l) => [l.accountId, l.debit, l.credit]),
      [
        [1, 0, 38.25],
        [7, 38.25, 0],
      ],
    );
    assert.equal(plan[1].payoutId, 'po_1');
    assert.equal(plan[1].payoutReturn, false);
    // Clearing: +38.25 on the day, -38.25 at the payout.
    const clearing = [...day, ...payout]
      .filter((l) => l.accountId === 1)
      .reduce((s, l) => s + l.debit - l.credit, 0);
    assert.equal(Math.round(clearing * 100), 0);
  });

  it('books a returned payout back into Stripe on the day it came back', () => {
    const [j] = planJournals(
      [
        bt({
          id: 'txn_pf',
          type: 'payout_failure',
          reportingCategory: 'payout_reversal',
          amount: 3825,
          net: 3825,
          arrivalDate: '2026-11-09 00:00:00',
          sourceRef: 'po_1',
        }),
      ],
      'UTC',
    );
    assert.equal(j.date, '2026-11-02');
    assert.equal(j.payoutReturn, true);
    assert.deepEqual(
      journalLines(j, ACCOUNTS).map((l) => [l.accountId, l.debit, l.credit]),
      [
        [1, 38.25, 0],
        [7, 0, 38.25],
      ],
    );
  });

  it('adds roles that share an account and drops lines that net to zero', () => {
    const [j] = planJournals(
      [
        bt({ id: 'a', type: 'charge', amount: 1000, fee: 0, net: 1000 }),
        bt({ id: 'b', type: 'refund', amount: -1000, net: -1000 }),
      ],
      'UTC',
    );
    assert.deepEqual(journalLines(j, { ...ACCOUNTS, refunds: 2 }), []);
    assert.equal(journalLines(j, ACCOUNTS).length, 2);
  });

  it('fails when a role has no account', () => {
    const [j] = planJournals(
      [bt({ id: 'a', type: 'charge', amount: 1000, fee: 30, net: 970 })],
      'UTC',
    );
    assert.throws(
      () => journalLines(j, { clearing: 1, revenue: 2 }),
      /No account for fees/,
    );
  });

  it('keeps the same fingerprint for the same journal and changes it when a line changes', () => {
    const one = planJournals(
      [bt({ id: 'a', type: 'charge', amount: 1000, fee: 30, net: 970 })],
      'UTC',
    )[0];
    const again = planJournals(
      [bt({ id: 'a', type: 'charge', amount: 1000, fee: 30, net: 970 })],
      'UTC',
    )[0];
    const more = planJournals(
      [
        bt({ id: 'a', type: 'charge', amount: 1000, fee: 30, net: 970 }),
        bt({ id: 'b', type: 'charge', amount: 200, fee: 10, net: 190 }),
      ],
      'UTC',
    )[0];
    const h = (j: typeof one) => journalHash(j, journalLines(j, ACCOUNTS));
    assert.equal(h(one), h(again));
    assert.notEqual(h(one), h(more));
  });

  it('describes what a journal holds', () => {
    assert.equal(
      describeCounts({ charge: 12, refund: 1 }),
      '12 charges, 1 refund',
    );
    assert.equal(describeCounts({ fees: 2, stripe_fee: 0 }), '2 fees');
  });
});
