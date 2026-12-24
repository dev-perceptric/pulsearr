import { fmtChange, fmtMoneyExact, fmtNum, fmtPoints, fmtRate, fromMinor } from "../lib/format.ts";
import { changeTone, fmtDelta, metricOf } from "../lib/metrics.ts";
import { isDay } from "../lib/ranges.ts";
import { DIMS, valueLabel, type Dim, type Filters } from "./breakdownState.ts";
import { wholeMoney } from "./overviewState.ts";

// Explore (020_explore.sql): visitors split by one thing, then another, with what they brought. What's picked lives in
// the address (?by=landing&then=source&sort=visitors&compare=1, beside the filters), and a saved view is that address.

/** `paid` and `paid_mrr` leave out customers from before the first visit, so rates never count them (as the Overview's). */
export type Cell = { visitors: number | null; people: number | null; customers: number; new_mrr: number; paid: number; paid_mrr: number };
/** `before` is null when visits weren't counted for all of those days. */
export type Row = { value: string | null; label: string; known: boolean; now: Cell; before: Cell | null };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const text = (v: unknown) => (typeof v === "string" && v ? v : null);

function cell(r: Obj, before: "" | "before_", known: boolean): Cell {
  const at = (k: string) => r[before + k];
  const [customers, new_mrr] = [num(at("customers")), num(at("new_mrr"))];
  return { visitors: known && at("visitors") != null ? num(at("visitors")) : null, people: known ? num(at("people")) : null, customers, new_mrr, paid: before ? customers : num(r.tracked_customers), paid_mrr: before ? new_mrr : num(r.tracked_mrr) };
}

export function parseExplore(by: Dim, rows: unknown): Row[] {
  return (Array.isArray(rows) ? rows : []).filter(isObj).map((r) => {
    const known = r.known === true;
    const value = known && typeof r.label === "string" ? r.label : null;
    return { value, known, label: known ? valueLabel(by, value) : "No visit seen", now: cell(r, "", known), before: r.before_customers == null ? null : cell(r, "before_", known) };
  });
}

/** All rows added up: the Overview's numbers. */
export function totalOf(rows: Row[]): Row {
  const add = (cells: Cell[], known: Cell[]): Cell => {
    const sum = (k: "customers" | "new_mrr" | "paid" | "paid_mrr") => cells.reduce((a, c) => a + c[k], 0);
    const seen = (k: "visitors" | "people") => (known.some((c) => c[k] === null) ? null : known.reduce((a, c) => a + c[k]!, 0));
    return { visitors: seen("visitors"), people: seen("people"), customers: sum("customers"), new_mrr: sum("new_mrr"), paid: sum("paid"), paid_mrr: sum("paid_mrr") };
  };
  const known = rows.filter((r) => r.known);
  const before = rows.some((r) => !r.before) ? null : add(rows.map((r) => r.before!), known.map((r) => r.before!));
  return { value: null, label: "Total", known: true, now: add(rows.map((r) => r.now), known.map((r) => r.now)), before };
}

/** The most rows our API sends for one read (PGRST_DB_MAX_ROWS). */
const MOST_ROWS = 1000;
/** A split and its total. A site can have more first pages than one read sends, so then the total comes from a split
 *  that's always short, and still counts everyone. */
export async function withTotal(by: Dim, read: (by: Dim) => Promise<Row[]>): Promise<{ rows: Row[]; total: Row }> {
  const rows = await read(by);
  return { rows, total: totalOf(rows.length < MOST_ROWS ? rows : await read("device")) };
}

// ---------- Columns ----------

export type ColId = "visitors" | "people" | "customers" | "rate" | "new_mrr" | "per_visitor";
export const COLS: { id: ColId; label: string; money: boolean }[] = [
  { id: "visitors", label: "Visitors", money: false },
  { id: "people", label: "Identified", money: false },
  { id: "customers", label: "Customers", money: true },
  { id: "rate", label: "Conversion", money: true },
  { id: "new_mrr", label: "New MRR", money: true },
  { id: "per_visitor", label: "MRR per visitor", money: true },
];
/** Without Stripe there are only visitors to show. */
export const colsFor = (stripe: boolean) => COLS.filter((c) => stripe || !c.money);

export function valueOf(c: Cell, id: ColId): number | null {
  if (id === "rate") return c.visitors ? c.paid / c.visitors : null;
  if (id === "per_visitor") return c.visitors ? c.paid_mrr / c.visitors : null;
  return c[id];
}

export function cellText(c: Cell, id: ColId, currency: string): string {
  const v = valueOf(c, id);
  if (v == null) return "—";
  if (id === "rate") return fmtRate(v);
  if (id === "new_mrr") return wholeMoney(v, currency);
  if (id === "per_visitor") return fmtMoneyExact(fromMinor(v, currency), currency.toUpperCase());
  return fmtNum(v, 0);
}

export function changeOf(r: Row, id: ColId, currency: string): { text: string; tone: "green" | "red" | undefined } {
  const [now, was] = [valueOf(r.now, id), r.before && valueOf(r.before, id)];
  const [people, mrr] = [metricOf("active_customers")!, metricOf("new_mrr")!];
  const tone = changeTone(people, now, was);
  if (id === "rate") {
    const points = fmtPoints(now == null || was == null ? null : now - was);
    // A change too small to show has no color either.
    return { text: points, tone: /[1-9]/.test(points) ? tone : undefined };
  }
  if (id === "per_visitor") return now == null || !was ? { text: "—", tone: undefined } : { text: fmtChange((now - was) / was), tone };
  if (id === "new_mrr") return { text: fmtDelta(mrr, fromMinor(now, currency), fromMinor(was, currency), currency), tone };
  return { text: fmtDelta(people, now, was, currency), tone };
}

/** In order of one column, most first unless `up`. What can't be known goes last either way, and equals keep the
 *  database's order: most new MRR, then most visitors. */
export function sortRows(rows: Row[], id: ColId, up: boolean): Row[] {
  return [...rows].sort((a, b) => {
    const [x, y] = [valueOf(a.now, id), valueOf(b.now, id)];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return up ? x - y : y - x;
  });
}

/** Rows with something in the range; compared, the ones from before that have gone show too. */
export const rowsShown = (rows: Row[], compare: boolean) => (compare ? rows : rows.filter((r) => r.now.visitors || r.now.people || r.now.customers));

/** The row where a visitor is worth most, for Otto. A row of a few visitors proves nothing, so it doesn't count. */
export function standout(rows: Row[], total: Row, currency: string): string | null {
  const worth = (r: Row) => valueOf(r.now, "per_visitor") ?? 0;
  const top = rows.filter((r) => r.value !== null && r.now.paid >= 3 && (r.now.visitors ?? 0) >= 50).sort((a, b) => worth(b) - worth(a))[0];
  if (!top || worth(top) <= worth(total)) return null;
  return `${top.label} brought ${cellText(top.now, "per_visitor", currency)} of new MRR per visitor. Overall it's ${cellText(total.now, "per_visitor", currency)}.`;
}

/** The table for a spreadsheet: tabs between cells. Pages and campaigns are whatever a visitor's address said, so one a
 *  spreadsheet would run as a formula stays text, as in src/lib/csv.ts. */
export function tableText(by: Dim, rows: Row[], total: Row, currency: string, stripe: boolean): string {
  const cols = colsFor(stripe);
  const name = (s: string) => s.replace(/[\t\r\n]+/g, " ").replace(/^(?=[=+\-@])/, "'");
  return [[DIMS[by], ...cols.map((c) => c.label)], ...[...rows, total].map((r) => [name(r.label), ...cols.map((c) => cellText(r.now, c.id, currency))])].map((r) => r.join("\t")).join("\n");
}

// ---------- What's picked ----------

export type View = { by: Dim; then: Dim; sort: ColId; up: boolean; compare: boolean };
/** What to split by next, most telling first. */
const ORDER: Dim[] = ["landing", "source", "country", "device", "browser", "channel", "campaign", "os"];

/** What the address asks for. A thing that's filtered has one value left, so another takes its place in the split until
 *  the filter goes. */
export function viewFromQuery(search: string, filters: Filters): View {
  const q = new URLSearchParams(search);
  const dim = (k: string, or: Dim) => (Object.hasOwn(DIMS, q.get(k) ?? "") ? (q.get(k) as Dim) : or);
  const free = (not?: Dim) => ORDER.find((d) => d !== not && !(d in filters)) ?? ORDER.find((d) => d !== not)!;
  let [by, then] = [dim("by", "source"), dim("then", "landing")];
  if (by in filters) by = free(then in filters ? undefined : then);
  if (then in filters || then === by) then = free(by);
  const [sort, way] = (q.get("sort") ?? "").split(".");
  return { by, then, sort: COLS.find((c) => c.id === sort)?.id ?? "new_mrr", up: way === "up", compare: q.get("compare") === "1" };
}

/** The part of the address a view is made of. Days and the website stay as they are when one opens. */
const VIEW_KEYS = ["by", "then", "sort", "compare", ...Object.keys(DIMS)];
export function viewQuery(search: string): string {
  const q = new URLSearchParams(search);
  for (const k of [...q.keys()]) if (!VIEW_KEYS.includes(k)) q.delete(k);
  return q.toString();
}
/** The address with a view opened in it. */
export function openView(search: string, view: string): string {
  const q = new URLSearchParams(search);
  for (const k of VIEW_KEYS) q.delete(k);
  for (const [k, v] of new URLSearchParams(viewQuery(view))) q.set(k, v);
  return q.toString();
}

export const PRESETS: { name: string; query: string }[] = [
  { name: "First pages that sell", query: "by=landing&then=source" },
  { name: "Countries on phones", query: "by=country&then=source&device=Phone" },
];

export type SavedView = { id: string; name: string; query: string; created_by: string | null };
export const parseViews = (v: unknown): SavedView[] =>
  (Array.isArray(v) ? v : []).filter(isObj).flatMap((r) => (typeof r.id === "string" && typeof r.name === "string" && typeof r.query === "string" ? [{ id: r.id, name: r.name, query: r.query, created_by: text(r.created_by) }] : []));

// ---------- The customers behind a row ----------

export type Buyer = { source_id: string; customer_id: string; name: string; email: string | null; day: string; new_mrr: number; source: string | null };
export type Buyers = { total: number; new_mrr: number; rows: Buyer[] };

export function parseBuyers(v: unknown): Buyers | null {
  if (!isObj(v) || !Array.isArray(v.rows)) return null;
  return {
    total: num(v.total),
    new_mrr: num(v.new_mrr),
    rows: v.rows.filter(isObj).flatMap((r) => {
      const [source_id, customer_id, day] = [text(r.source_id), text(r.customer_id), text(r.day)];
      if (!source_id || !customer_id || !day || !isDay(day)) return [];
      return [{ source_id, customer_id, name: text(r.name) ?? text(r.email) ?? customer_id, email: text(r.name) ? text(r.email) : null, day, new_mrr: num(r.new_mrr), source: text(r.source) }];
    }),
  };
}
