// PulseARR B3: the SaaS metrics, from the MRR movements and each customer's MRR days. Ported from the old PulseARR
// app's read functions (supabase/migrations/009_mrr.sql), same definitions. Pure, so the numbers are tested by hand.
//
// Money is whole cents in the company currency. Rates are fractions (0.05 is 5%). A window is [from, to], whole UTC
// days. "At start" is the end of the day before `from`; "at end" is the end of `to`. Any division by 0 is null.
//   mrr                  MRR at end
//   arr                  MRR at end x 12
//   new_mrr, expansion_mrr, reactivation_mrr, contraction_mrr, churned_mrr
//                        that kind of movement summed over the window (contraction and churned as positive amounts)
//   net_new_mrr          new + expansion + reactivation - contraction - churned
//   active_customers     customers with MRR above 0 at end
//   new_customers        customers whose first MRR began in the window
//   arpu                 MRR at end / active customers at end
//   customer_churn_rate  churned customers in the window / active customers at start
//   revenue_churn_rate   (churned + contraction) / MRR at start
//   nrr                  of the customers with MRR at start: their MRR at end / their MRR at start
//   grr                  of those customers: the sum of the smaller of MRR at end and MRR at start / MRR at start
//   ltv                  ARPU at end / monthly customer churn, where monthly churn is the churned customers in the 30
//                        days ending at `to` / active customers the day before those 30 days
//   quick_ratio          (new + expansion + reactivation) / (contraction + churned)
import { dayText, parseDay } from './mrr/days';

export type MovementKind =
  | 'new'
  | 'expansion'
  | 'contraction'
  | 'churn'
  | 'reactivation';

export const METRIC_IDS = [
  'mrr',
  'arr',
  'net_new_mrr',
  'new_mrr',
  'expansion_mrr',
  'reactivation_mrr',
  'contraction_mrr',
  'churned_mrr',
  'active_customers',
  'new_customers',
  'arpu',
  'customer_churn_rate',
  'revenue_churn_rate',
  'nrr',
  'grr',
  'ltv',
  'quick_ratio',
] as const;
export type MetricId = (typeof METRIC_IDS)[number];

/** One day's totals. contraction_mrr and churned_mrr are positive amounts lost. */
export type DailyRow = {
  day: string;
  mrr: number;
  newMrr: number;
  expansionMrr: number;
  reactivationMrr: number;
  contractionMrr: number;
  churnedMrr: number;
  activeCustomers: number;
  newCustomers: number;
  reactivatedCustomers: number;
  churnedCustomers: number;
};

export type MovementIn = { day: string; kind: MovementKind; amount: number };

/** A customer's MRR from `from` until the day before `to` (null: still). */
export type CustomerDayIn = {
  customerId: string;
  from: string;
  to: string | null;
  mrr: number;
};

/** The company's totals for every day from the first movement to `until`, from all customers' movements. */
export function dailyTotals(
  movements: MovementIn[],
  until: string,
): DailyRow[] {
  if (!movements.length) return [];
  const byDay = new Map<number, MovementIn[]>();
  for (const m of movements) {
    const d = parseDay(m.day);
    byDay.set(d, [...(byDay.get(d) ?? []), m]);
  }
  const first = Math.min(...byDay.keys());
  const last = Math.max(parseDay(until), ...byDay.keys());
  const out: DailyRow[] = [];
  let mrr = 0;
  let active = 0;
  for (let d = first; d <= last; d++) {
    const row: DailyRow = {
      day: dayText(d),
      mrr: 0,
      newMrr: 0,
      expansionMrr: 0,
      reactivationMrr: 0,
      contractionMrr: 0,
      churnedMrr: 0,
      activeCustomers: 0,
      newCustomers: 0,
      reactivatedCustomers: 0,
      churnedCustomers: 0,
    };
    for (const m of byDay.get(d) ?? []) {
      mrr += m.amount;
      if (m.kind === 'new') {
        row.newMrr += m.amount;
        row.newCustomers++;
      } else if (m.kind === 'reactivation') {
        row.reactivationMrr += m.amount;
        row.reactivatedCustomers++;
      } else if (m.kind === 'expansion') row.expansionMrr += m.amount;
      else if (m.kind === 'contraction') row.contractionMrr -= m.amount;
      else if (m.kind === 'churn') {
        row.churnedMrr -= m.amount;
        row.churnedCustomers++;
      }
    }
    active +=
      row.newCustomers + row.reactivatedCustomers - row.churnedCustomers;
    row.mrr = mrr;
    row.activeCustomers = active;
    out.push(row);
  }
  return out;
}

/** The rows sorted by day, with lookups by day. */
export class Daily {
  private readonly days: number[];

  constructor(private readonly rows: DailyRow[]) {
    this.rows = [...rows].sort((a, b) =>
      a.day < b.day ? -1 : a.day > b.day ? 1 : 0,
    );
    this.days = this.rows.map((r) => parseDay(r.day));
  }

  /** The latest row on or before the day (none: null). */
  at(day: number): DailyRow | null {
    let lo = 0;
    let hi = this.days.length - 1;
    let found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (this.days[mid] <= day) {
        found = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return found < 0 ? null : this.rows[found];
  }

  /** The rows with from <= day <= to. */
  between(from: number, to: number): DailyRow[] {
    const out: DailyRow[] = [];
    for (let i = 0; i < this.days.length; i++)
      if (this.days[i] >= from && this.days[i] <= to) out.push(this.rows[i]);
    return out;
  }

  get first(): string | null {
    return this.rows[0]?.day ?? null;
  }
}

export type Retention = { nrr: number | null; grr: number | null };

/** NRR and GRR over [from, to] from the customers' MRR days. */
export function retention(
  days: CustomerDayIn[],
  from: string,
  to: string,
): Retention {
  const f = parseDay(from);
  const t = parseDay(to);
  const per = new Map<string, { start: number; end: number }>();
  for (const x of days) {
    const a = parseDay(x.from);
    const b = x.to == null ? null : parseDay(x.to);
    const c = per.get(x.customerId) ?? { start: 0, end: 0 };
    // In force at the end of the day before `from`, and at the end of `to`.
    if (a < f && (b == null || b >= f)) c.start += x.mrr;
    if (a <= t && (b == null || b > t)) c.end += x.mrr;
    per.set(x.customerId, c);
  }
  let start = 0;
  let end = 0;
  let kept = 0;
  for (const c of per.values()) {
    if (c.start <= 0) continue;
    start += c.start;
    end += c.end;
    kept += Math.min(c.start, c.end);
  }
  return start
    ? { nrr: end / start, grr: kept / start }
    : { nrr: null, grr: null };
}

const div = (a: number, b: number): number | null => (b ? a / b : null);

/** Every metric over [from, to]. `ret` gives NRR and GRR for the window (from the customers' days). */
export function windowMetrics(
  daily: Daily,
  from: string,
  to: string,
  ret: Retention,
): Record<MetricId, number | null> {
  const f = parseDay(from);
  const t = parseDay(to);
  const s = daily.at(f - 1);
  const e = daily.at(t);
  const sMrr = s?.mrr ?? 0;
  const sActive = s?.activeCustomers ?? 0;
  const eMrr = e?.mrr ?? 0;
  const eActive = e?.activeCustomers ?? 0;
  const sum = (k: keyof DailyRow, rows: DailyRow[]) =>
    rows.reduce((acc, r) => acc + (r[k] as number), 0);
  const w = daily.between(f, t);
  const newMrr = sum('newMrr', w);
  const expansion = sum('expansionMrr', w);
  const reactivation = sum('reactivationMrr', w);
  const contraction = sum('contractionMrr', w);
  const churned = sum('churnedMrr', w);
  const churnedCustomers = sum('churnedCustomers', w);

  const churn30 = sum('churnedCustomers', daily.between(t - 29, t));
  const active30 = daily.at(t - 30)?.activeCustomers ?? 0;
  const ltv =
    !active30 || !churn30 || !eActive
      ? null
      : eMrr / eActive / (churn30 / active30);

  return {
    mrr: eMrr,
    arr: eMrr * 12,
    net_new_mrr: newMrr + expansion + reactivation - contraction - churned,
    new_mrr: newMrr,
    expansion_mrr: expansion,
    reactivation_mrr: reactivation,
    contraction_mrr: contraction,
    churned_mrr: churned,
    active_customers: eActive,
    new_customers: sum('newCustomers', w),
    arpu: div(eMrr, eActive),
    customer_churn_rate: div(churnedCustomers, sActive),
    revenue_churn_rate: div(churned + contraction, sMrr),
    nrr: ret.nrr,
    grr: ret.grr,
    ltv,
    quick_ratio: div(newMrr + expansion + reactivation, contraction + churned),
  };
}

/** The window of the same length just before [from, to]. */
export function previousWindow(
  from: string,
  to: string,
): { from: string; to: string } {
  const f = parseDay(from);
  const len = parseDay(to) - f + 1;
  return { from: dayText(f - len), to: dayText(f - 1) };
}

export type Interval = 'day' | 'week' | 'month' | 'quarter' | 'year';

/** The periods from the one holding `from` to the one holding `to`, each cut to [from, to], labeled with its first day. */
export function periods(
  from: string,
  to: string,
  interval: Interval,
): { label: string; from: string; to: string }[] {
  const f = parseDay(from);
  const t = parseDay(to);
  const out: { label: string; from: string; to: string }[] = [];
  const startOf = (d: number) => {
    const date = new Date(d * 86_400_000);
    const y = date.getUTCFullYear();
    const m = date.getUTCMonth();
    if (interval === 'day') return d;
    if (interval === 'week') return d - ((date.getUTCDay() + 6) % 7); // Monday
    const month =
      interval === 'month' ? m : interval === 'quarter' ? m - (m % 3) : 0;
    return Date.UTC(y, month, 1) / 86_400_000;
  };
  const next = (d: number) => {
    if (interval === 'day') return d + 1;
    if (interval === 'week') return d + 7;
    const date = new Date(d * 86_400_000);
    const step = interval === 'month' ? 1 : interval === 'quarter' ? 3 : 12;
    return (
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + step, 1) / 86_400_000
    );
  };
  for (let p = startOf(f); p <= t; p = next(p)) {
    if (out.length >= 1500) throw new RangeError('Pick a shorter range');
    out.push({
      label: dayText(p),
      from: dayText(Math.max(p, f)),
      to: dayText(Math.min(next(p) - 1, t)),
    });
  }
  return out;
}

/**
 * Cash in the bank, burn and runway. Burn is the average monthly drop in cash over the last three months; a company
 * whose cash grew is not burning, and its runway is null.
 */
export function cashRunway(
  cashNow: number,
  cashThreeMonthsAgo: number,
): { cash: number; burn: number | null; runwayMonths: number | null } {
  const burn = (cashThreeMonthsAgo - cashNow) / 3;
  if (burn <= 0) return { cash: cashNow, burn: null, runwayMonths: null };
  return {
    cash: cashNow,
    burn: Math.round(burn),
    runwayMonths: cashNow > 0 ? cashNow / burn : 0,
  };
}
