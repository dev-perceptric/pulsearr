// PulseARR B4: the monthly deferred revenue journals. Pure functions.
//
// The Stripe books (B2) put each Stripe charge into revenue the day it is paid, and refunds into Stripe Refunds.
// Each month one journal moves the change in what is still owed to customers (deferred revenue, plus credit on their
// Stripe balance) between revenue and the Deferred Revenue account:
//   owed more at the end of the month   Dr Stripe Sales   Cr Deferred Revenue
//   owed less                           Dr Deferred Revenue   Cr Stripe Sales
// After it, Stripe Sales less Stripe Refunds for the month is the month's earned revenue (tax aside: B2 books tax
// in Stripe Sales, as before), and the Deferred Revenue account holds what is still owed.
// When the books start after the first Stripe invoice, an opening journal brings in what was owed the day before
// the start month: Dr Opening Balance Equity, Cr Deferred Revenue.
import { createHash } from 'node:crypto';
import { RevMonthOut, nextMonth } from './schedule';

export type PlannedPosting = {
  key: string;
  kind: 'opening' | 'month';
  month: string;
  /** The last day of the month. */
  date: string;
  /** Cents. Positive: more is owed (Dr revenue, Cr deferred). */
  amount: number;
};

export const prevMonth = (m: string) => {
  const [y, mm] = m.split('-').map(Number);
  return mm === 1 ? `${y - 1}-12` : `${y}-${String(mm - 1).padStart(2, '0')}`;
};

export function lastDay(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

/** What is owed (deferred + credit) at the end of each month; 0 before the first, the last value after. */
export function owedAt(months: RevMonthOut[]) {
  const by = new Map(months.map((m) => [m.month, m.deferred + m.credit]));
  const first = months[0]?.month;
  const last = months[months.length - 1];
  return (m: string) =>
    !first || m < first
      ? 0
      : (by.get(m) ?? (last ? last.deferred + last.credit : 0));
}

/** The journals from the start month through the last month (both "YYYY-MM"). */
export function planPostings(
  months: RevMonthOut[],
  startMonth: string,
  lastMonth: string,
): PlannedPosting[] {
  const owed = owedAt(months);
  const out: PlannedPosting[] = [];
  const before = prevMonth(startMonth);
  const opening = owed(before);
  if (opening)
    out.push({
      key: 'opening',
      kind: 'opening',
      month: before,
      date: lastDay(before),
      amount: opening,
    });
  for (let m = startMonth; m <= lastMonth; m = nextMonth(m)) {
    const amount = owed(m) - owed(prevMonth(m));
    if (amount)
      out.push({
        key: `month:${m}`,
        kind: 'month',
        month: m,
        date: lastDay(m),
        amount,
      });
  }
  return out;
}

export type PostingLine = {
  accountId: number;
  debit: number;
  credit: number;
  note: string;
};

/** The journal's two lines, in currency units. */
export function postingLines(
  p: PlannedPosting,
  accounts: { revenue: number; deferred: number; opening: number },
  toMajor: (cents: number) => number,
): PostingLine[] {
  const v = toMajor(Math.abs(p.amount));
  const other = p.kind === 'opening' ? accounts.opening : accounts.revenue;
  const otherNote =
    p.kind === 'opening'
      ? 'Deferred revenue before the books start'
      : p.amount > 0
        ? 'Billed, not earned yet'
        : 'Earned from earlier billing';
  const more = p.amount > 0;
  return [
    {
      accountId: other,
      debit: more ? v : 0,
      credit: more ? 0 : v,
      note: otherNote,
    },
    {
      accountId: accounts.deferred,
      debit: more ? 0 : v,
      credit: more ? v : 0,
      note: 'Deferred revenue',
    },
  ];
}

export function postingHash(p: PlannedPosting, lines: PostingLine[]): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        d: p.date,
        l: lines.map((l) => [l.accountId, l.debit, l.credit]),
      }),
    )
    .digest('hex')
    .slice(0, 40);
}
