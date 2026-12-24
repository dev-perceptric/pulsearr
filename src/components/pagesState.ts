import { fmtChange, fmtLong, fmtNum, fmtPercent } from "../lib/format.ts";
import { changeTone, metricOf } from "../lib/metrics.ts";
import { isDay } from "../lib/ranges.ts";
import { parseBuyers, type Buyer } from "./exploreState.ts";
import { wholeMoney } from "./overviewState.ts";

// What people do on each page (023_pages.sql): the days as a whole, every page, one page, the busiest hours, who's on
// the website now, and the links that take people off it (026_links.sql). Pure, so the tests run it directly.

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const maybe = (v: unknown) => (v == null || !Number.isFinite(Number(v)) ? null : Number(v));
const text = (v: unknown) => (typeof v === "string" && v ? v : null);
const list = (v: unknown) => (Array.isArray(v) ? v : []).filter(isObj);
const share = (part: number, whole: number) => (whole > 0 ? part / whole : null);

export type PageRow = { path: string; visitors: number; views: number; seconds: number | null; stops: number; lefts: number; customers: number; new_mrr: number };
export type Pages = { views: number; before_views: number | null; visits: number; per_visit: number | null; seconds: number | null; one_page: number | null; total: number; rows: PageRow[] };

export function parsePages(v: unknown): Pages | null {
  if (!isObj(v) || !Array.isArray(v.rows)) return null;
  return {
    views: num(v.views),
    before_views: maybe(v.before_views),
    visits: num(v.visits),
    per_visit: share(num(v.visit_views), num(v.visits)),
    seconds: maybe(v.visit_seconds),
    // Of the visits that are over: someone still reading their first page may open another.
    one_page: share(num(v.one_page), num(v.ended)),
    total: num(v.total),
    rows: list(v.rows).flatMap((r) =>
      text(r.path) ? [{ path: text(r.path)!, visitors: num(r.visitors), views: num(r.views), seconds: maybe(r.seconds), stops: num(r.stops), lefts: num(r.lefts), customers: num(r.customers), new_mrr: num(r.new_mrr) }] : [],
    ),
  };
}

/** Whether any time was sent. Until the first one, the screen has no time on it at all. */
export const hasTime = (p: Pages) => p.seconds !== null || p.rows.some((r) => r.seconds !== null);

export type Key = { label: string; value: string; change?: string; tone?: "green" | "red" };
/** The strip on top. */
export function keyNumbers(p: Pages): Key[] {
  const people = metricOf("active_customers")!;
  return [
    { label: "Page views", value: fmtNum(p.views), change: p.before_views ? fmtChange((p.views - p.before_views) / p.before_views) : undefined, tone: changeTone(people, p.views, p.before_views) },
    { label: "Pages per visit", value: fmtNum(p.per_visit, 1) },
    hasTime(p) ? { label: "Time per visit", value: fmtLong(p.seconds) } : { label: "Visits", value: fmtNum(p.visits) },
    { label: "Left after one page", value: fmtPercent(p.one_page) },
  ];
}

export type PageCol = "visitors" | "views" | "seconds" | "left" | "new_mrr";
export const PAGE_COLS: { id: PageCol; label: string; tip?: string }[] = [
  { id: "visitors", label: "Visitors" },
  { id: "views", label: "Views" },
  { id: "seconds", label: "Time on page" },
  { id: "left", label: "Left here" },
  { id: "new_mrr", label: "New MRR", tip: "From customers who saw the page before paying. One customer can count on several pages." },
];
export const pageCols = (time: boolean, stripe: boolean) => PAGE_COLS.filter((c) => (c.id !== "seconds" || time) && (c.id !== "new_mrr" || stripe));

const pageValue = (r: PageRow, id: PageCol) => (id === "left" ? share(r.lefts, r.stops) : r[id]);
export function pageCell(r: PageRow, id: PageCol, currency: string): string {
  const v = pageValue(r, id);
  if (id === "seconds") return fmtLong(v);
  if (id === "left") return fmtPercent(v);
  return id === "new_mrr" ? wholeMoney(r.new_mrr, currency) : fmtNum(v);
}
/** Most first unless `up`. What can't be known goes last either way, and equals keep the database's order. */
export const sortPages = (rows: PageRow[], id: PageCol, up: boolean) =>
  [...rows].sort((a, b) => {
    const [x, y] = [pageValue(a, id), pageValue(b, id)];
    return x === null || y === null ? (x === y ? 0 : x === null ? 1 : -1) : up ? x - y : y - x;
  });
/** The column in the address: ?sort=views, ?sort=views.up. */
export function sortFromQuery(search: string): { id: PageCol; up: boolean } {
  const [id, way] = (new URLSearchParams(search).get("sort") ?? "").split(".");
  return { id: PAGE_COLS.find((c) => c.id === id)?.id ?? "visitors", up: way === "up" };
}

// ---------- One page ----------

export type Way = { path: string | null; share: number };
export type PageDetail = { visitors: number; views: number; seconds: number | null; days: { day: string; views: number }[]; before: Way[]; after: Way[]; customers: number; new_mrr: number; rows: Buyer[] };

export function parsePage(v: unknown): PageDetail | null {
  const buyers = isObj(v) ? parseBuyers({ total: v.customers, new_mrr: v.new_mrr, rows: v.rows }) : null;
  if (!isObj(v) || !buyers) return null;
  const ways = (x: unknown): Way[] => list(x).map((r) => ({ path: text(r.path), share: share(num(r.n), num(v.stops)) ?? 0 }));
  return {
    visitors: num(v.visitors), views: num(v.views), seconds: maybe(v.seconds),
    days: list(v.days).flatMap((d) => (isDay(d.day) ? [{ day: d.day, views: num(d.views) }] : [])),
    before: ways(v.before), after: ways(v.after), customers: buyers.total, new_mrr: buyers.new_mrr, rows: buyers.rows,
  };
}

// ---------- Busiest hours ----------

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const hourText = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
/** Visits by weekday (Monday first) and hour. */
export type Hours = { grid: number[][]; max: number; busiest: string | null };

export function parseHours(rows: unknown): Hours {
  const grid = WEEKDAYS.map(() => Array<number>(24).fill(0));
  let top = { n: 0, day: 0, hour: 0 };
  for (const r of list(rows)) {
    const [day, hour, n] = [num(r.dow) - 1, num(r.hour), num(r.visits)];
    if (!grid[day] || !(hour in grid[day])) continue;
    grid[day][hour] = n;
    if (n > top.n) top = { n, day, hour };
  }
  return { grid, max: top.n, busiest: top.n ? `${WEEKDAYS[top.day]}, ${hourText(top.hour)}` : null };
}

// ---------- Now ----------

export type Here = { id: string; name: string | null; email: string | null; user_id: string | null; mrr: number; path: string | null };
export type OnNow = { total: number; paying: number; rows: Here[] };
export const parseOnNow = (v: unknown): OnNow | null =>
  isObj(v) ? { total: num(v.total), paying: num(v.paying), rows: list(v.rows).flatMap((r) => (text(r.id) ? [{ id: text(r.id)!, name: text(r.name), email: text(r.email), user_id: text(r.user_id), mrr: num(r.mrr), path: text(r.path) }] : [])) } : null;

// ---------- Links to other websites ----------

export type LinkRow = { to: string; visitors: number; clicks: number; new_mrr: number };
export type Links = { total: number; rows: LinkRow[] };
export const parseLinks = (v: unknown): Links | null =>
  isObj(v) ? { total: num(v.total), rows: list(v.rows).flatMap((r) => (text(r.to) ? [{ to: text(r.to)!, visitors: num(r.visitors), clicks: num(r.clicks), new_mrr: num(r.new_mrr) }] : [])) } : null;
