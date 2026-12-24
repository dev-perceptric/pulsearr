// Cohorts (docs/m2-plan.md): customers grouped by the month their first MRR began, and how much of each group is left
// at the end of each month after. Rows come from cohort_retention (018_customers.sql). Pure, so it's tested in Node.

import { num } from "./metrics.ts";
import { isDay } from "./ranges.ts";

export type CohortBy = "customers" | "mrr";
/** One month of one cohort: what's left, and whether the month is still running. */
export type CohortCell = { customers: number; mrr: number; partial: boolean };
export type Cohort = { month: string; customers: number; mrr: number; cells: CohortCell[] };

/** The rows as one cohort a line, oldest first, cells by month since they joined. A row with a gap before it drops out. */
export function parseCohorts(rows: unknown): Cohort[] {
  if (!Array.isArray(rows)) return [];
  const by = new Map<string, Cohort>();
  const ok = (rows as Record<string, unknown>[]).flatMap((r) => {
    const [month, customers, start, active, mrr] = [num(r?.month), num(r?.customers), num(r?.start_mrr), num(r?.active), num(r?.mrr)];
    return r && isDay(r.cohort) && month != null && customers && start && active != null && mrr != null ? [{ cohort: r.cohort, month, customers, start, active, mrr, partial: r.partial === true }] : [];
  });
  for (const r of ok.sort((a, b) => (a.cohort < b.cohort ? -1 : a.cohort > b.cohort ? 1 : a.month - b.month))) {
    const c = by.get(r.cohort) ?? { month: r.cohort, customers: r.customers, mrr: r.start, cells: [] };
    by.set(r.cohort, c);
    if (r.month === c.cells.length) c.cells.push({ customers: r.active, mrr: r.mrr, partial: r.partial });
  }
  return [...by.values()];
}

/** The share of a cohort left in a cell. MRR can pass 100% when the ones who stayed pay more. */
export const retained = (c: Cohort, i: number, by: CohortBy): number | null => (c.cells[i] ? c.cells[i]![by] / c[by] : null);

/** Every cohort together, month by month: what's left of all the ones that finished that month, over what they began with. */
export function averageRetention(cohorts: Cohort[], by: CohortBy): (number | null)[] {
  const n = Math.max(0, ...cohorts.map((c) => c.cells.length));
  return Array.from({ length: n }, (_, i) => {
    const done = cohorts.filter((c) => c.cells[i] && !c.cells[i]!.partial);
    const start = done.reduce((s, c) => s + c[by], 0);
    return start ? done.reduce((s, c) => s + c.cells[i]![by], 0) / start : null;
  });
}
