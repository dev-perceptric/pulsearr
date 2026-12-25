// The public demo (docs/demo.md): one made-up company, Acme, on the real screens. These ids are also written out in
// supabase/migrations/027_demo_links.sql, which only ever reads that one workspace; tests/demo.test.ts keeps them the same.
// Pure, so the web app, the worker and the tests share it.

export const DEMO = {
  user: "dec0de00-0000-4000-8000-000000000001",
  workspace: "dec0de00-0000-4000-8000-000000000002",
  source: "dec0de00-0000-4000-8000-000000000003",
  site: "dec0de00-0000-4000-8000-000000000004",
  account: "acct_AcmeDemo",
  name: "Acme",
  domain: "acme.example",
  currency: "usd",
} as const;

/** Where the demo's screens live, and where they read from. */
export const DEMO_BASE = "/demo";
export const DEMO_API = "/api/demo";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{4}-\d{2}-\d{2}[T ][\d:.]{5,15}(Z|[+-]\d{2}(:?\d{2})?)$/;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
type Kind = "date" | "time" | "uuid" | "text" | "path" | "count" | "rows" | "filters";
const isDate = (v: string) => DATE.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const FITS: Record<Kind, (v: unknown) => boolean> = {
  date: (v) => typeof v === "string" && isDate(v),
  time: (v) => typeof v === "string" && TIME.test(v) && Number.isFinite(Date.parse(v)),
  uuid: (v) => typeof v === "string" && UUID.test(v),
  text: (v) => typeof v === "string" && v.length <= 200,
  path: (v) => typeof v === "string" && v.length <= 500,
  count: (v) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 200,
  // A list that grows by a page at a time.
  rows: (v) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 5000,
  filters: (v) => typeof v === "object" && v !== null && !Array.isArray(v) && JSON.stringify(v).length <= 2000,
};

const range = { p_from: "date", p_to: "date" } as const;
/** Everything the demo can read, and what each takes. A name that isn't here is refused before the database is asked. */
export const DEMO_READS: Record<string, Record<string, Kind>> = {
  overview: { ...range, p_interval: "text", p_site: "uuid", p_filters: "filters" },
  breakdown: { p_by: "text", ...range, p_site: "uuid", p_filters: "filters" },
  explore: { p_by: "text", ...range, p_site: "uuid", p_filters: "filters" },
  explore_customers: { ...range, p_site: "uuid", p_filters: "filters" },
  pages: { ...range, p_site: "uuid", p_filters: "filters" },
  page: { p_path: "path", ...range, p_site: "uuid", p_filters: "filters" },
  links: { ...range, p_site: "uuid", p_filters: "filters" },
  on_now: { p_site: "uuid" },
  busy_hours: { ...range, p_tz: "text", p_site: "uuid", p_filters: "filters" },
  channel_report: { p_by: "text", ...range, p_site: "uuid" },
  channel_quality: { p_by: "text", p_site: "uuid" },
  visitor_list: { p_show: "text", p_search: "text", p_before: "time", p_before_id: "uuid", p_limit: "count", p_source: "text", p_site: "uuid" },
  visitor_profile: { p_id: "uuid" },
  visitor_journey: { p_id: "uuid", p_before: "time", p_limit: "count" },
  moment: { p_id: "uuid" },
  feed: { p_before: "time", p_limit: "count" },
  metric_summary: range,
  metric_series: { p_metric: "text", ...range, p_interval: "text" },
  metric_movements: { p_metric: "text", ...range },
  metric_window: { p_metric: "text", ...range },
  customer_list: { p_search: "text", p_status: "text", p_sort: "text", p_limit: "rows" },
  customer_profile: { p_source: "uuid", p_customer: "text" },
  cohort_retention: { p_months: "count" },
  sources: {},
  sites: {},
  workspaces: {},
};

/** The tables the screens select from. The rest of DEMO_READS are functions. */
export const DEMO_TABLES = ["sources", "sites", "workspaces"] as const;

export type DemoRead = { fn: string; args: Record<string, unknown> };

/**
 * One read, checked: its name is on the list and every argument has the right shape. Arguments are kept in the list's
 * order, so the same question always has the same key. The workspace is dropped, as there's only one. Null when it's
 * not something the demo answers.
 */
export function demoRead(fn: string, body: unknown): DemoRead | null {
  const spec = Object.hasOwn(DEMO_READS, fn) ? DEMO_READS[fn] : undefined;
  if (!spec || (body != null && (typeof body !== "object" || Array.isArray(body)))) return null;
  const given = (body ?? {}) as Record<string, unknown>;
  if (Object.keys(given).some((k) => k !== "p_ws" && !Object.hasOwn(spec, k))) return null;
  const args: Record<string, unknown> = {};
  for (const [name, kind] of Object.entries(spec)) {
    const v = given[name];
    if (v == null) continue;
    if (!FITS[kind](v)) return null;
    args[name] = v;
  }
  return { fn, args };
}
