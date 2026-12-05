// PulseARR B4: revenue recognition schedules. Pure functions: no database, no Stripe.
//
// Each paid invoice line is revenue for its service period. A full calendar month of service earns the same share,
// so an annual plan from January 1 earns one twelfth each month, leap years included. A month the period only partly
// covers earns its share by days: 10 of February's 28 days is 10/28 of a month. The shares are scaled to add up to
// the line exactly, and each line is rounded to cents once, at the end (largest remainder), so nothing drifts.
//
// What changes a schedule:
// - Paid late: time already served before the invoice was paid is earned on the day it is paid.
// - Refund: the refund comes out of what the invoice has not earned yet, spread over its lines; what is left keeps
//   its schedule. A refund larger than what is left takes the rest back from revenue on the refund day.
// - Service stops early (the subscription ended before the period did): what is left is earned on the day it ends.
// - Plan changes: Stripe bills them as proration lines ("unused time" credits and "remaining time" charges) with
//   their own periods, so they follow the same rules. A credit Stripe keeps on the customer's balance is counted
//   with deferred revenue until a later invoice uses it.
//
// Days: service periods are UTC days, as Stripe bills them. Paid and refund days are the company's days, the same
// days the Stripe books (B2) use. Months are "YYYY-MM".
import {
  Q,
  ZERO,
  add,
  cmp,
  div,
  isZero,
  mul,
  q,
  sub,
  sum,
} from '@/modules/PulseMetrics/lib/mrr/rational';
import { dayText, parseDay } from '@/modules/PulseMetrics/lib/mrr/days';

export type RevLineIn = {
  id: string;
  subscriptionId?: string | null;
  /** Cents, after discounts, before tax. A credit is negative. */
  amount: number;
  /** First day of service. */
  start?: string | null;
  /** The day after the last day of service (Stripe's period end). */
  end?: string | null;
};

export type RevInvoiceIn = {
  id: string;
  customerId: string;
  /** The day it was paid (a $0 or credit invoice: the day it was finalized). */
  paidDay: string;
  lines: RevLineIn[];
  /** The customer's Stripe balance after this invoice, in cents (negative is a credit). */
  endingBalance?: number | null;
};

export type RevRefundIn = {
  id: string;
  invoiceId: string;
  day: string;
  /** Cents of revenue refunded (tax taken out). */
  amount: number;
};

export type RevEndIn = { subscriptionId: string; day: string };

export type RevInput = {
  invoices: RevInvoiceIn[];
  refunds?: RevRefundIn[];
  ends?: RevEndIn[];
  /** Months run at least to this day's month. */
  asOf?: string;
};

export type RevLineOut = {
  lineId: string;
  invoiceId: string;
  customerId: string;
  subscriptionId: string | null;
  billedDay: string;
  billedMonth: string;
  amount: number;
  refunded: number;
  /** Revenue by month, oldest first. Months with nothing are left out. */
  months: { month: string; amount: number }[];
};

export type RevRefundOut = {
  refundId: string;
  invoiceId: string;
  customerId: string;
  day: string;
  amount: number;
};

export type RevMonthOut = {
  month: string;
  billed: number;
  refunded: number;
  recognized: number;
  /** Billed, less refunds, less revenue, to the end of the month. */
  deferred: number;
  /** Credits on customers' Stripe balances at the end of the month. */
  credit: number;
};

export type RevResult = {
  lines: RevLineOut[];
  refunds: RevRefundOut[];
  /** Credit on each customer's balance from each day on. */
  credits: { customerId: string; day: string; credit: number }[];
  months: RevMonthOut[];
};

// ---------- days and months ----------

const DAY_MS = 86_400_000;

function ymd(day: number) {
  const d = new Date(day * DAY_MS);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
}

export const monthOf = (day: number) => dayText(day).slice(0, 7);
export const monthOfText = (day: string) => day.slice(0, 7);

const monthStart = (y: number, m: number) => Date.UTC(y, m, 1) / DAY_MS;

/** The months [a, b) touches, with the days it covers and the month's length. */
function monthsIn(a: number, b: number) {
  const out: { month: string; days: number; dim: number }[] = [];
  let d = a;
  while (d < b) {
    const { y, m } = ymd(d);
    const next = monthStart(y, m + 1);
    const to = Math.min(next, b);
    out.push({
      month: monthOf(d),
      days: to - d,
      dim: next - monthStart(y, m),
    });
    d = to;
  }
  return out;
}

/** Months of service in [a, b): full months count 1, partial months by days. */
function weight(a: number, b: number): Q {
  if (b <= a) return ZERO;
  return sum(monthsIn(a, b).map((x) => q(x.days, x.dim)));
}

const floorQ = (x: Q): bigint =>
  x.n >= 0n ? x.n / x.d : -((-x.n + x.d - 1n) / x.d);

/** Whole numbers, one per part, that add up to `total`: floors, then the largest remainders get one more. */
export function apportion(parts: Q[], total: bigint): bigint[] {
  const floors = parts.map(floorQ);
  let left = total - floors.reduce((a, b) => a + b, 0n);
  const order = parts
    .map((p, i) => ({ i, r: sub(p, q(floors[i])) }))
    .sort((a, b) => cmp(b.r, a.r) || a.i - b.i);
  const out = [...floors];
  // The floors never add up to more than the total, so only ones are added.
  for (let k = 0; left > 0n && order.length; k = (k + 1) % order.length, left--)
    out[order[k].i] += 1n;
  return out;
}

// ---------- one line's schedule ----------

type Seg = { from: number; to: number; amt: Q };
type Pt = { day: number; amt: Q };

class LineSchedule {
  segs: Seg[] = [];
  pts: Pt[] = [];
  refunded = 0n;

  constructor(
    readonly line: RevLineIn,
    readonly invoice: RevInvoiceIn,
    readonly billed: number,
  ) {
    const a = q(line.amount);
    const s = line.start ? parseDay(line.start) : null;
    const e = line.end ? parseDay(line.end) : null;
    if (s != null && e != null && e > s)
      this.segs.push({ from: s, to: e, amt: a });
    else this.pts.push({ day: billed, amt: a });
  }

  /** What is not earned yet at the start of day t. */
  restAt(t: number): Q {
    return sum(
      this.segs.map((g) =>
        g.to <= t
          ? ZERO
          : g.from >= t
            ? g.amt
            : mul(g.amt, div(weight(t, g.to), weight(g.from, g.to))),
      ),
    );
  }

  /** Keep only what is earned before day t; return what was left and the last day of service it covered. */
  cut(t: number): { rest: Q; to: number } {
    let rest = ZERO;
    let to = t;
    const keep: Seg[] = [];
    for (const g of this.segs) {
      if (g.to <= t) {
        keep.push(g);
        continue;
      }
      to = Math.max(to, g.to);
      if (g.from >= t) {
        rest = add(rest, g.amt);
        continue;
      }
      const earned = mul(g.amt, div(weight(g.from, t), weight(g.from, g.to)));
      keep.push({ from: g.from, to: t, amt: earned });
      rest = add(rest, sub(g.amt, earned));
    }
    this.segs = keep;
    return { rest, to };
  }

  /** Take `r` cents off what is left at day t. Anything past what was left comes off revenue on day t. */
  refund(t: number, r: bigint) {
    this.refunded += r;
    const { rest, to } = this.cut(t);
    const left = sub(rest, q(r));
    if (left.n > 0n && to > t) this.segs.push({ from: t, to, amt: left });
    else if (!isZero(left)) this.pts.push({ day: t, amt: left });
  }

  /** Service stopped at day t: what is left is earned that day. */
  stop(t: number) {
    const { rest } = this.cut(t);
    if (!isZero(rest)) this.pts.push({ day: t, amt: rest });
  }

  /** Nothing is earned before the invoice is paid: earlier service is earned on the paid day. */
  clampTo(b: number) {
    let early = ZERO;
    const keep: Seg[] = [];
    for (const g of this.segs) {
      if (g.from >= b) keep.push(g);
      else if (g.to <= b) early = add(early, g.amt);
      else {
        const before = mul(g.amt, div(weight(g.from, b), weight(g.from, g.to)));
        early = add(early, before);
        keep.push({ from: b, to: g.to, amt: sub(g.amt, before) });
      }
    }
    this.segs = keep;
    for (const p of this.pts) if (p.day < b) early = add(early, p.amt);
    this.pts = this.pts.filter((p) => p.day >= b);
    if (!isZero(early)) this.pts.push({ day: b, amt: early });
  }

  /** Revenue by month, rounded to cents once, adding up to the line less its refunds. */
  months(): { month: string; amount: number }[] {
    const by = new Map<string, Q>();
    const put = (m: string, v: Q) => by.set(m, add(by.get(m) ?? ZERO, v));
    for (const g of this.segs) {
      const w = weight(g.from, g.to);
      for (const x of monthsIn(g.from, g.to))
        put(x.month, mul(g.amt, div(q(x.days, x.dim), w)));
    }
    for (const p of this.pts) put(monthOf(p.day), p.amt);
    const months = [...by.keys()].sort();
    const total = BigInt(this.line.amount) - this.refunded;
    const cents = apportion(
      months.map((m) => by.get(m)!),
      total,
    );
    return months
      .map((month, i) => ({ month, amount: Number(cents[i]) }))
      .filter((x) => x.amount !== 0);
  }
}

// ---------- everything ----------

export const nextMonth = (m: string) => {
  const [y, mm] = m.split('-').map(Number);
  return mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, '0')}`;
};

export function schedule(input: RevInput): RevResult {
  const refundsBy = new Map<string, RevRefundIn[]>();
  for (const r of input.refunds ?? [])
    refundsBy.set(r.invoiceId, [...(refundsBy.get(r.invoiceId) ?? []), r]);
  const endOf = new Map<string, number>();
  for (const e of input.ends ?? []) {
    const d = parseDay(e.day);
    const was = endOf.get(e.subscriptionId);
    if (was == null || d < was) endOf.set(e.subscriptionId, d);
  }

  const lines: RevLineOut[] = [];
  const refunds: RevRefundOut[] = [];
  const invoices = [...input.invoices].sort((a, b) =>
    a.paidDay < b.paidDay
      ? -1
      : a.paidDay > b.paidDay
        ? 1
        : a.id < b.id
          ? -1
          : 1,
  );

  for (const inv of invoices) {
    const b = parseDay(inv.paidDay);
    const sched = inv.lines
      .filter((l) => l.amount)
      .map((l) => new LineSchedule(l, inv, b));
    // Refunds and early ends, in day order (refunds first on the same day).
    type Ev = { day: number; refund?: RevRefundIn; stop?: number };
    const evs: Ev[] = [];
    for (const r of refundsBy.get(inv.id) ?? [])
      evs.push({ day: Math.max(parseDay(r.day), b), refund: r });
    const stops = new Set<number>();
    for (const l of sched) {
      const e = l.line.subscriptionId ? endOf.get(l.line.subscriptionId) : null;
      if (e != null) stops.add(e);
    }
    for (const s of stops) evs.push({ day: s, stop: s });
    evs.sort(
      (x, y) => x.day - y.day || (x.refund ? -1 : 1) - (y.refund ? -1 : 1),
    );

    for (const ev of evs) {
      if (ev.refund) {
        const r = BigInt(ev.refund.amount);
        if (r === 0n) continue;
        const rests = sched.map((l) => l.restAt(ev.day));
        const open = sched
          .map((l, i) => ({ l, rest: rests[i] }))
          .filter((x) => x.rest.n > 0n);
        if (open.length) {
          const total = sum(open.map((x) => x.rest));
          const shares = apportion(
            open.map((x) => mul(q(r), div(x.rest, total))),
            r,
          );
          open.forEach((x, i) => x.l.refund(ev.day, shares[i]));
        } else if (sched.length) {
          const biggest = sched.reduce((m, l) =>
            l.line.amount > m.line.amount ? l : m,
          );
          biggest.refund(ev.day, r);
        }
        refunds.push({
          refundId: ev.refund.id,
          invoiceId: inv.id,
          customerId: inv.customerId,
          day: dayText(ev.day),
          amount: Number(r),
        });
      } else if (ev.stop != null) {
        for (const l of sched) {
          const e = l.line.subscriptionId
            ? endOf.get(l.line.subscriptionId)
            : null;
          if (e === ev.stop) l.stop(ev.stop);
        }
      }
    }
    for (const l of sched) {
      l.clampTo(b);
      lines.push({
        lineId: l.line.id,
        invoiceId: inv.id,
        customerId: inv.customerId,
        subscriptionId: l.line.subscriptionId ?? null,
        billedDay: inv.paidDay,
        billedMonth: monthOfText(inv.paidDay),
        amount: l.line.amount,
        refunded: Number(l.refunded),
        months: l.months(),
      });
    }
  }
  // Refunds on invoices that aren't counted (not paid, another currency) change nothing here.

  // Credits on customers' balances.
  const credits: RevResult['credits'] = [];
  const lastCredit = new Map<string, number>();
  for (const inv of invoices) {
    if (inv.endingBalance == null) continue;
    const credit = Math.max(0, -inv.endingBalance);
    if ((lastCredit.get(inv.customerId) ?? 0) === credit) continue;
    lastCredit.set(inv.customerId, credit);
    credits.push({ customerId: inv.customerId, day: inv.paidDay, credit });
  }

  // Months from the first billing to the last revenue (or asOf).
  const billed = new Map<string, number>();
  const refunded = new Map<string, number>();
  const recognized = new Map<string, number>();
  const bump = (m: Map<string, number>, k: string, v: number) =>
    m.set(k, (m.get(k) ?? 0) + v);
  for (const l of lines) {
    bump(billed, l.billedMonth, l.amount);
    for (const x of l.months) bump(recognized, x.month, x.amount);
  }
  for (const r of refunds) bump(refunded, monthOfText(r.day), r.amount);
  const months = monthTotals(
    { billed, refunded, recognized },
    credits,
    input.asOf,
  );
  return { lines, refunds, credits, months };
}

/**
 * Month by month from the first month with anything to the last (or asOf's month): billed, refunded and earned in
 * the month, and deferred revenue and customer credit at its end.
 */
export function monthTotals(
  by: {
    billed: Map<string, number>;
    refunded: Map<string, number>;
    recognized: Map<string, number>;
  },
  credits: { customerId: string; day: string; credit: number }[],
  asOf?: string,
): RevMonthOut[] {
  const all = [
    ...by.billed.keys(),
    ...by.recognized.keys(),
    ...by.refunded.keys(),
    ...credits.map((c) => monthOfText(c.day)),
  ].sort();
  const months: RevMonthOut[] = [];
  if (!all.length) return months;
  let last = all[all.length - 1];
  if (asOf && monthOfText(asOf) > last) last = monthOfText(asOf);
  let deferred = 0;
  const credit = new Map<string, number>();
  let ci = 0;
  const sorted = [...credits].sort((a, b) =>
    a.day < b.day ? -1 : a.day > b.day ? 1 : 0,
  );
  for (let m = all[0]; m <= last; m = nextMonth(m)) {
    const b = by.billed.get(m) ?? 0;
    const r = by.refunded.get(m) ?? 0;
    const rec = by.recognized.get(m) ?? 0;
    deferred += b - r - rec;
    while (ci < sorted.length && monthOfText(sorted[ci].day) <= m) {
      credit.set(sorted[ci].customerId, sorted[ci].credit);
      ci++;
    }
    months.push({
      month: m,
      billed: b,
      refunded: r,
      recognized: rec,
      deferred,
      credit: [...credit.values()].reduce((x, c) => x + c, 0),
    });
  }
  return months;
}
