// PulseARR B2: Stripe balance transactions as journal entries. Pure functions: no database, no Stripe.
//
// Every balance transaction moves the Stripe balance by its net (amount - fee). In the books:
//   Stripe Clearing   debit net
//   Stripe Fees       debit fee
//   its own account   credit amount  (Sales for charges, Refunds, Disputes, Adjustments; the bank for payouts)
// so each one balances by itself (net + fee - amount = 0), and so does any sum of them.
//
// Activity (everything but payouts) is booked as one journal per day and currency, in the company's time zone.
// Each payout (and payout reversal) gets its own journal, dated the day the money reaches the bank, so it matches
// the deposit in the bank feed. After a payout, the clearing account holds only what Stripe hasn't paid out yet.
//
// Amounts stay in Stripe's minor units (cents) until the last step, so sums are exact. Charges in other currencies
// are already in the balance currency at Stripe's own exchange rate (the balance transaction's amount).
import { createHash } from 'node:crypto';

export type BookRole =
  | 'clearing'
  | 'revenue'
  | 'refunds'
  | 'disputes'
  | 'fees'
  | 'other'
  | 'payout';
export const BOOK_ROLES: BookRole[] = [
  'clearing',
  'revenue',
  'refunds',
  'disputes',
  'fees',
  'other',
  'payout',
];

/** A stored balance transaction, as the books read it. */
export type BookBt = {
  id: string;
  type: string | null;
  reportingCategory: string | null;
  amount: number;
  fee: number;
  net: number;
  currency: string;
  /** UTC, "YYYY-MM-DD HH:MM:SS(.fff)" or ISO. */
  created: string;
  /** For payouts: the payout's arrival date (UTC). */
  arrivalDate?: string | null;
  sourceRef?: string | null;
};

const REVENUE = new Set(['charge', 'payment']);
const REFUNDS = new Set([
  'refund',
  'refund_failure',
  'partial_capture_reversal',
  'payment_refund',
  'payment_failure_refund',
  'charge_failure',
  'payment_failure',
]);
const DISPUTES = new Set(['dispute', 'dispute_reversal', 'adjustment_dispute']);
const FEES = new Set([
  'fee',
  'stripe_fee',
  'tax',
  'network_cost',
  'application_fee',
  'stripe_fx_fee',
]);
const PAYOUTS = new Set([
  'payout',
  'payout_reversal',
  'payout_cancel',
  'payout_failure',
]);

/** Which account a balance transaction's amount goes to. */
export function roleOf(
  bt: Pick<BookBt, 'type' | 'reportingCategory'>,
): Exclude<BookRole, 'clearing'> {
  const c = bt.reportingCategory || bt.type || '';
  const t = bt.type || '';
  if (PAYOUTS.has(c) || PAYOUTS.has(t)) return 'payout';
  if (REVENUE.has(c)) return 'revenue';
  if (REFUNDS.has(c)) return 'refunds';
  if (DISPUTES.has(c)) return 'disputes';
  if (FEES.has(c)) return 'fees';
  return 'other';
}

const ZERO_DECIMAL = new Set([
  'bif',
  'clp',
  'djf',
  'gnf',
  'jpy',
  'kmf',
  'krw',
  'mga',
  'pyg',
  'rwf',
  'ugx',
  'vnd',
  'vuv',
  'xaf',
  'xof',
  'xpf',
]);
const THREE_DECIMAL = new Set(['bhd', 'jod', 'kwd', 'omr', 'tnd']);

/** Digits after the decimal point in Stripe's amounts for a currency. */
export const exponentOf = (currency: string) =>
  ZERO_DECIMAL.has(currency.toLowerCase())
    ? 0
    : THREE_DECIMAL.has(currency.toLowerCase())
      ? 3
      : 2;

/** Minor units to a decimal amount, exact to the currency's digits. */
export function toMajor(minor: number, currency: string): number {
  const e = exponentOf(currency);
  return Number((minor / 10 ** e).toFixed(e));
}

const asUtc = (s: string) =>
  new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s.replace(' ', 'T')}Z`);

/** The calendar day of a UTC time in a time zone, as YYYY-MM-DD. */
export function dayIn(utc: string, timeZone: string): string {
  const d = asUtc(utc);
  let tz = timeZone || 'UTC';
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
  } catch {
    tz = 'UTC';
  }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** One journal to book: signed sums per role, debit positive, in minor units. */
export type PlannedJournal = {
  key: string;
  kind: 'day' | 'payout';
  date: string;
  currency: string;
  sums: Partial<Record<BookRole, number>>;
  counts: Partial<Record<string, number>>;
  btIds: string[];
  payoutId?: string | null;
  /** A payout journal for money coming back (a failed or canceled payout). */
  payoutReturn?: boolean;
};

function add(j: PlannedJournal, role: BookRole, v: number) {
  if (v) j.sums[role] = (j.sums[role] ?? 0) + v;
}

/** Group balance transactions into the journals that book them. */
export function planJournals(
  bts: BookBt[],
  timeZone: string,
): PlannedJournal[] {
  const out = new Map<string, PlannedJournal>();
  for (const bt of bts) {
    const role = roleOf(bt);
    const currency = bt.currency.toLowerCase();
    let j: PlannedJournal | undefined;
    if (role === 'payout') {
      const key = `payout:${bt.id}`;
      const paid = (bt.reportingCategory || bt.type) === 'payout';
      const date =
        bt.arrivalDate && paid
          ? dayIn(bt.arrivalDate, timeZone)
          : dayIn(bt.created, timeZone);
      j = {
        key,
        kind: 'payout',
        date,
        currency,
        sums: {},
        counts: {},
        btIds: [],
        payoutId: bt.sourceRef ?? null,
        payoutReturn: !paid,
      };
      out.set(key, j);
    } else {
      const date = dayIn(bt.created, timeZone);
      const key = `day:${date}:${currency}`;
      j = out.get(key);
      if (!j) {
        j = {
          key,
          kind: 'day',
          date,
          currency,
          sums: {},
          counts: {},
          btIds: [],
        };
        out.set(key, j);
      }
    }
    add(j, 'clearing', bt.net);
    add(j, 'fees', bt.fee);
    add(j, role, -bt.amount);
    const label = bt.reportingCategory || bt.type || 'other';
    j.counts[label] = (j.counts[label] ?? 0) + 1;
    j.btIds.push(bt.id);
  }
  return [...out.values()].sort((a, b) =>
    a.date < b.date ? -1 : a.date > b.date ? 1 : a.key < b.key ? -1 : 1,
  );
}

export type JournalLine = {
  role: BookRole;
  accountId: number;
  debit: number;
  credit: number;
  note: string;
};

const NOTES: Record<BookRole, string> = {
  clearing: 'Stripe balance',
  revenue: 'Stripe charges',
  refunds: 'Stripe refunds',
  disputes: 'Stripe disputes',
  fees: 'Stripe fees',
  other: 'Other Stripe activity',
  payout: 'Stripe payout',
};

/**
 * The journal's lines, one per account (roles that share an account are added together). Empty when everything nets
 * to zero. Throws when a role has no account.
 */
export function journalLines(
  j: PlannedJournal,
  accounts: Partial<Record<BookRole, number>>,
): JournalLine[] {
  const byAccount = new Map<number, { minor: number; roles: BookRole[] }>();
  for (const role of BOOK_ROLES) {
    const v = j.sums[role];
    if (!v) continue;
    const accountId = accounts[role];
    if (!accountId) throw new Error(`No account for ${role}`);
    const e = byAccount.get(accountId) ?? { minor: 0, roles: [] };
    e.minor += v;
    e.roles.push(role);
    byAccount.set(accountId, e);
  }
  const lines: JournalLine[] = [];
  for (const [accountId, { minor, roles }] of byAccount) {
    if (!minor) continue;
    const v = toMajor(Math.abs(minor), j.currency);
    lines.push({
      role: roles[0],
      accountId,
      debit: minor > 0 ? v : 0,
      credit: minor < 0 ? v : 0,
      note: roles.map((r) => NOTES[r]).join(', '),
    });
  }
  return lines;
}

/** A fingerprint of what the journal would say: when it changes, the journal is booked again. */
export function journalHash(j: PlannedJournal, lines: JournalLine[]): string {
  const body = JSON.stringify({
    d: j.date,
    c: j.currency,
    l: lines.map((l) => [l.accountId, l.debit, l.credit]).sort(),
  });
  return createHash('sha256').update(body).digest('hex').slice(0, 40);
}

/** "12 charges, 1 refund" from the counts. */
export function describeCounts(
  counts: Partial<Record<string, number>>,
): string {
  return Object.entries(counts)
    .filter(([, n]) => n)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(
      ([k, n]) =>
        `${n} ${k.replace(/_/g, ' ')}${n === 1 ? '' : k.endsWith('s') ? '' : 's'}`,
    )
    .join(', ');
}
