import { fmtChange, fmtMoneyExact, fmtNum, fmtPoints, fmtRate, fromMinor } from "../lib/format.ts";
import { changeTone, fmtDelta, fmtPlotted, metricOf } from "../lib/metrics.ts";
import type { ChannelRow } from "./visitorState.ts";

/** A row that brought visitors and money, from channel_report or breakdown. */
type Row = Pick<ChannelRow, "label" | "known" | "visitors" | "new_mrr">;

// What the Overview and its big moments say, worked out from 012_overview.sql's answers. Everything here is a fixed
// sentence filled with counted numbers. Money stays in minor units until it's written out.

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const count = (v: unknown): number | null => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const when = (v: unknown): string | null => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);

/** Null: not known for this window, which is never the same as zero. */
export type Side = { visitors: number | null; new_mrr: number | null; customers: number | null; tracked_mrr: number | null; tracked_customers: number | null };
export type Overview = {
  since: string | null;
  now: Side;
  before: Side;
  series: { period: string; visitors: number | null; new_mrr: number }[];
  goal: { target: number | null; new_mrr: number };
  newest: { id: string; at: string } | null;
};

const side = (v: unknown): Side => {
  const o = isObj(v) ? v : {};
  return { visitors: count(o.visitors), new_mrr: count(o.new_mrr), customers: count(o.customers), tracked_mrr: count(o.tracked_mrr), tracked_customers: count(o.tracked_customers) };
};

export function parseOverview(v: unknown): Overview | null {
  if (!isObj(v) || !isObj(v.now)) return null;
  const goal = isObj(v.goal) ? v.goal : {};
  const newest = isObj(v.newest) && str(v.newest.id) && when(v.newest.at) ? { id: str(v.newest.id)!, at: when(v.newest.at)! } : null;
  return {
    since: str(v.since),
    now: side(v.now),
    before: side(v.before),
    series: (Array.isArray(v.series) ? v.series : []).filter(isObj).filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(String(p.period))).map((p) => ({ period: String(p.period), visitors: count(p.visitors), new_mrr: count(p.new_mrr) ?? 0 })),
    goal: { target: count(goal.target), new_mrr: count(goal.new_mrr) ?? 0 },
    newest,
  };
}

const over = (a: number | null, b: number | null) => (a == null || !b ? null : a / b);

export type KpiId = "visitors" | "new_mrr" | "rate" | "per_visitor";
export type Kpi = { id: KpiId; label: string; value: string; change: string; tone?: "green" | "red" };

/** The four numbers at the top. A rate only counts from the first tracked day, so it never divides months of customers
 *  by a week of visitors. `stripe` is false before Stripe is connected: money isn't known then, rather than zero. */
export function kpis(o: Overview, currency: string, stripe = true): Kpi[] {
  const code = currency.toUpperCase();
  const people = metricOf("active_customers")!;
  const mrr = metricOf("new_mrr")!;
  const money = (n: number | null) => (stripe ? fromMinor(n, code) : null);
  const rate = (s: Side) => (stripe ? over(s.tracked_customers, s.visitors) : null);
  const per = (s: Side) => over(money(s.tracked_mrr), s.visitors);
  const [m1, m0] = [money(o.now.new_mrr), money(o.before.new_mrr)];
  const [r1, r0] = [rate(o.now), rate(o.before)];
  const [p1, p0] = [per(o.now), per(o.before)];
  return [
    { id: "visitors", label: "Visitors", value: fmtNum(o.now.visitors, 0), change: fmtDelta(people, o.now.visitors, o.before.visitors, code), tone: changeTone(people, o.now.visitors, o.before.visitors) },
    { id: "new_mrr", label: "New MRR", value: fmtPlotted(mrr, m1, code), change: fmtDelta(mrr, m1, m0, code), tone: changeTone(mrr, m1, m0) },
    { id: "rate", label: "Conversion rate", value: fmtRate(r1), change: fmtPoints(r1 == null || r0 == null ? null : r1 - r0), tone: changeTone(people, r1, r0) },
    { id: "per_visitor", label: "New MRR per visitor", value: fmtMoneyExact(p1, code), change: p1 == null || !p0 ? "—" : fmtChange((p1 - p0) / p0), tone: p0 ? changeTone(mrr, p1, p0) : undefined },
  ];
}

const many = (n: number, one: string, more = `${one}s`) => `${fmtNum(n, 0)} ${n === 1 ? one : more}`;

/** A part of a whole in words that stay true once rounded: "27%", "all", "under 1%", "over 99%". */
export function shareText(part: number, whole: number): string {
  if (part >= whole) return "all";
  const p = Math.round((part / whole) * 100);
  return p < 1 ? "under 1%" : p > 99 ? "over 99%" : `${p}%`;
}

export type Insight = { source: string; text: string };

/** The one thing worth saying: the source, other than people who came straight to the site, that brought the most new
 *  MRR. Null when none brought any. */
export function insight(sources: Row[], now: Side): Insight | null {
  const top = named(sources).filter((r) => r.label !== "Direct")[0];
  if (!top || !now.new_mrr || now.new_mrr < top.new_mrr) return null;
  const brought = `brought ${shareText(top.new_mrr, now.new_mrr)} of your new MRR.`;
  const short = `${top.label} ${brought}`;
  return { source: top.label, text: top.visitors && now.visitors ? `${top.label} sent ${fmtNum(top.visitors, 0)} of your ${many(now.visitors, "visitor")} and ${brought}` : short };
}

/** What Otto says when no source stands out. */
export function plainLine(now: Side, stripe = true): string {
  const paid = now.customers ? `${many(now.customers, "customer")} started paying.` : "Nobody started paying yet.";
  if (now.visitors == null) return paid;
  return stripe ? `${many(now.visitors, "visitor")} came by. ${paid}` : `${many(now.visitors, "visitor")} came by.`;
}

/** Why there's nobody to break down, if there's nobody: no website, no first visit yet, nobody like the picks, or a range
 *  without visitors. Null when there are some, or when only their money is left to show. */
export function quietScene(sites: { last_event_at: string | null }[], now: { visitors: number | null; new_mrr: number | null }, filtered: boolean): "site" | "waiting" | "quiet" | "search" | null {
  if (!sites.length) return "site";
  if (!sites.some((s) => s.last_event_at)) return "waiting";
  return now.visitors === 0 || (now.visitors == null && !now.new_mrr) ? (filtered ? "search" : "quiet") : null;
}

const named = <R extends Row>(rows: R[]) => rows.filter((r) => r.known && r.label !== "None" && r.new_mrr > 0).sort((a, b) => b.new_mrr - a.new_mrr || (a.label < b.label ? -1 : 1));

/** The period with the most new MRR, the first one on a tie; -1 when there was none. */
export function bestPeriod(series: { new_mrr: number }[]): number {
  let best = -1;
  series.forEach((p, i) => {
    if (p.new_mrr > (best < 0 ? 0 : series[best]!.new_mrr)) best = i;
  });
  return best;
}

/** How far along the goal is. `part` is 0 to 1, for the bar. */
export const goalProgress = (g: Overview["goal"]) => (g.target ? { part: Math.min(1, Math.max(0, g.new_mrr / g.target)), left: Math.max(0, g.target - g.new_mrr) } : null);

/** Money with cents only when there are any: "$6,000", "$49.50". */
export function wholeMoney(minor: number, currency: string): string {
  const n = fromMinor(minor, currency)!;
  const text = fmtMoneyExact(n, currency.toUpperCase());
  return Number.isInteger(n) ? text.replace(/\.0+$/, "") : text;
}

// ---------- Big moments ----------

export type Moment = {
  id: string; kind: "signup" | "cancel"; at: string; amount: number; currency: string; who: string; visitor: string | null;
  channel: string | null; source: string | null; since: string | null; reason: string | null;
};

// Stripe's own list of reasons (cancellation_details.feedback). "Other" says nothing, so it isn't here.
const FEEDBACK: Record<string, string> = {
  customer_service: "Customer service was less than expected",
  low_quality: "Quality was less than expected",
  missing_features: "Some features are missing",
  switched_service: "Switching to a different service",
  too_complex: "Too hard to use",
  too_expensive: "Too expensive",
  unused: "Not used enough",
};

export function parseMoment(v: unknown): Moment | null {
  if (!isObj(v) || !str(v.id) || !when(v.at) || (v.kind !== "signup" && v.kind !== "cancel")) return null;
  return {
    id: str(v.id)!, kind: v.kind, at: when(v.at)!, amount: Math.abs(count(v.amount) ?? 0), currency: str(v.currency) ?? "usd",
    who: str(v.name) ?? str(v.email) ?? str(v.customer_id) ?? "A customer", visitor: str(v.visitor), channel: str(v.channel), source: str(v.source),
    since: when(v.since), reason: str(v.comment)?.trim() || FEEDBACK[str(v.feedback) ?? ""] || null,
  };
}

/** How someone found the site, to end "started paying…". A source named after its own channel has no name of its own. */
export function foundBy(channel: string | null, source: string | null): string {
  if (!channel || !source) return "";
  const own = source !== channel;
  switch (channel) {
    case "AI search":
      return ` after finding you in a ${source} answer`;
    case "Organic search":
      return ` after finding you on ${source}`;
    case "Social":
      return own ? ` after finding you on ${source}` : " after finding you on social media";
    case "Paid":
      return own ? ` after clicking your ad on ${source}` : " after clicking your ad";
    case "Email":
      return " after opening your email";
    case "Affiliate":
      return own ? ` after ${source} sent them your way` : " after an affiliate sent them your way";
    case "Referral":
      return ` after following a link on ${source}`;
    case "Campaign":
      return own ? ` after coming from ${source}` : " after coming from your campaign";
    default:
      return " after coming straight to your site";
  }
}

/** How long someone stayed: "5 days", "7 months", "2 years". */
export function stayed(since: string, until: string): string {
  const [a, b] = [new Date(since), new Date(until)];
  const days = Math.floor((b.getTime() - a.getTime()) / 86_400_000);
  if (days < 1) return "less than a day";
  const months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth() - (b.getUTCDate() < a.getUTCDate() ? 1 : 0);
  if (months < 1) return many(days, "day");
  return months < 24 ? many(months, "month") : many(Math.floor(months / 12), "year");
}

export function momentLine(m: Moment): string {
  if (m.kind === "signup") return `${m.who} started paying${foundBy(m.channel, m.source)}.`;
  const left = `${m.who} left${m.since ? ` after ${stayed(m.since, m.at)}` : ""}.`;
  return m.reason ? `${left} The reason given: “${m.reason}${/[.!?…]$/.test(m.reason) ? "" : "."}”` : left;
}

const HOUR = 3_600_000;

/** Whether the newest new customer is news to this browser. `seen` is the time of the last one it knew about (null on
 *  its first look, when only the last hour counts as news), `mark` what to keep for next time. */
export function celebrate(newest: Overview["newest"], seen: string | null, now = Date.now()): { show: string | null; mark: string } {
  const known = seen && Number.isFinite(Date.parse(seen)) ? Date.parse(seen) : now - HOUR;
  const at = newest ? Date.parse(newest.at) : NaN;
  return { show: at > known ? newest!.id : null, mark: new Date(Math.max(known, at || 0)).toISOString() };
}
