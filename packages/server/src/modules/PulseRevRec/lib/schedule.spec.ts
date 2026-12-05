// PulseARR B4: revenue schedules against hand-worked cases (test/fixtures/pulse-revrec/*.json). Each case's notes
// show the working; every month's revenue, deferred balance and credit must match to the cent.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RevInput, apportion, schedule } from './schedule';
import { q } from '@/modules/PulseMetrics/lib/mrr/rational';

type Case = {
  name: string;
  notes: string[];
  input: RevInput;
  expected: {
    recognized: Record<string, number>;
    deferred?: Record<string, number>;
    credit?: Record<string, number>;
  };
};

const DIR = join(
  __dirname,
  '..',
  '..',
  '..',
  '..',
  'test',
  'fixtures',
  'pulse-revrec',
);
const cases: Case[] = readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => JSON.parse(readFileSync(join(DIR, f), 'utf8')));

test('covers upgrades, downgrades, refunds, cancellations and leap years', () => {
  const names = cases.map((c) => c.name);
  for (const want of [
    'upgrade_mid_term',
    'monthly_to_annual_upgrade',
    'downgrade_with_credit',
    'refund_and_cancel',
    'partial_refund_keeps_service',
    'refund_after_earned',
    'cancel_now_no_refund',
    'monthly_cancel_at_period_end',
    'leap_year_full_months',
    'leap_year_feb_29_start',
  ])
    expect(names).toContain(want);
});

for (const c of cases) {
  describe(c.name, () => {
    const r = schedule(c.input);
    const byMonth = new Map(r.months.map((m) => [m.month, m]));

    test('revenue each month', () => {
      const got = Object.fromEntries(
        r.months
          .filter((m) => m.recognized)
          .map((m) => [m.month, m.recognized]),
      );
      expect(got).toEqual(c.expected.recognized);
    });

    test('deferred and credit at month ends', () => {
      for (const [m, v] of Object.entries(c.expected.deferred ?? {}))
        expect([m, byMonth.get(m)?.deferred]).toEqual([m, v]);
      for (const [m, v] of Object.entries(c.expected.credit ?? {}))
        expect([m, byMonth.get(m)?.credit]).toEqual([m, v]);
    });

    test('every line earns exactly what was billed, less refunds', () => {
      for (const l of r.lines)
        expect(l.months.reduce((a, x) => a + x.amount, 0)).toBe(
          l.amount - l.refunded,
        );
      const last = r.months[r.months.length - 1];
      const billed = r.months.reduce((a, m) => a + m.billed, 0);
      const refunded = r.months.reduce((a, m) => a + m.refunded, 0);
      const earned = r.months.reduce((a, m) => a + m.recognized, 0);
      expect(last.deferred).toBe(billed - refunded - earned);
    });

    test('the same result whatever order the invoices come in', () => {
      const shuffled: RevInput = {
        ...c.input,
        invoices: [...c.input.invoices].reverse(),
        refunds: [...(c.input.refunds ?? [])].reverse(),
      };
      expect(schedule(shuffled)).toEqual(r);
    });
  });
}

test('apportion keeps the total and gives leftovers to the largest remainders', () => {
  expect(apportion([q(10, 3), q(10, 3), q(10, 3)], 10n)).toEqual([4n, 3n, 3n]);
  expect(apportion([q(-5, 2), q(15, 2)], 5n)).toEqual([-2n, 7n]);
  expect(apportion([q(1, 2), q(1, 2)], 1n)).toEqual([1n, 0n]);
});
