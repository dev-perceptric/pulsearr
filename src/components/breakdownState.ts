import { countryName, languageName } from "../lib/format.ts";

// The Overview's breakdowns (013_breakdowns.sql, and 026_links.sql for languages): what visitors can be split and filtered by, and how the picks are kept
// in the address (?country=DE&device=Phone; an empty value picks the visitors without one).

export type Dim = "channel" | "source" | "campaign" | "landing" | "country" | "device" | "browser" | "os" | "language";
export const DIMS: Record<Dim, string> = { channel: "Channel", source: "Source", campaign: "Campaign", landing: "First page", country: "Country", device: "Device", browser: "Browser", os: "System", language: "Language" };
const KEYS = Object.keys(DIMS) as Dim[];
/** What there is to pick from. Languages only once a website has some: before that everyone's would be unknown. */
export const dimsOf = (sites: { has_languages: boolean }[] | null) => KEYS.filter((k) => k !== "language" || sites?.some((s) => s.has_languages));

/** One value per name. Null: visitors without one, such as those who came by no campaign. */
export type Filters = Partial<Record<Dim, string | null>>;

/** `value` is what a filter takes; `label` what people read. `known` is false for customers no visit was seen for. */
export type BreakdownRow = { value: string | null; label: string; known: boolean; visitors: number | null; customers: number; new_mrr: number };

export const valueLabel = (by: Dim, value: string | null) => (value == null ? (by === "campaign" ? "None" : "Unknown") : by === "country" ? countryName(value) : by === "language" ? languageName(value) : value);

type Obj = Record<string, unknown>;
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

export function parseBreakdown(by: Dim, rows: unknown): BreakdownRow[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((r): r is Obj => typeof r === "object" && r !== null)
    .map((r) => {
      const known = r.known === true;
      const value = known && typeof r.label === "string" ? r.label : null;
      return { value, known, label: known ? valueLabel(by, value) : "No visit seen", visitors: !known || r.visitors == null ? null : num(r.visitors), customers: num(r.customers), new_mrr: num(r.new_mrr) };
    });
}

export function filtersFromQuery(search: string): Filters {
  const q = new URLSearchParams(search);
  return Object.fromEntries(KEYS.filter((k) => q.has(k)).map((k) => [k, q.get(k)!.slice(0, 1000) || null]));
}

/** The picks with one more, one changed, or (undefined) one fewer. */
export function withFilter(f: Filters, by: Dim, value: string | null | undefined): Filters {
  const next = { ...f, [by]: value ?? null };
  if (value === undefined) delete next[by];
  return next;
}

/** The same picks give the same key, whatever order they were made in. */
export const filterKey = (f: Filters) => JSON.stringify(KEYS.filter((k) => k in f).map((k) => [k, f[k]]));

export const filterText = (by: Dim, value: string | null) => `${DIMS[by]}: ${valueLabel(by, value)}`;

/** How long a row's bar is, 0 to 1, next to the row with the most. Rows are in order of the money they brought, so bars
 *  show money too. When none brought any, both go by visitors. */
export function barOf(r: BreakdownRow, rows: BreakdownRow[]): number {
  const size = rows.some((x) => x.new_mrr > 0) ? (x: BreakdownRow) => x.new_mrr : (x: BreakdownRow) => x.visitors ?? 0;
  return Math.max(0, size(r)) / Math.max(1, ...rows.map(size));
}
