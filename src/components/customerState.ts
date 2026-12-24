// Customers as the screens show them: the list, one customer's page and the export. Rows come from customer_list and
// customer_profile (018_customers.sql). Pure, so it's tested in Node (tests/customers.test.ts).

import { localDay } from "../lib/chart.ts";
import { toCsv } from "../lib/csv.ts";
import { fmtDate, fmtMoneyExact, fromMinor } from "../lib/format.ts";
import { num, type Point } from "../lib/metrics.ts";
import { isDay, periodEnd, periodStart, addDays, type Interval } from "../lib/ranges.ts";
import { FEED_LABEL, feedTone, type FeedKind } from "./sourceState.ts";

export type CustomerStatus = "active" | "past_due" | "paused" | "trialing" | "free" | "canceled" | "none";
export const STATUS_LABEL: Record<CustomerStatus, string> = { active: "Active", past_due: "Past due", paused: "Paused", trialing: "Trialing", free: "Free", canceled: "Canceled", none: "No subscription" };
/** A color only for something to look at, as in the feed. */
export const statusTone = (s: CustomerStatus): "red" | "amber" | "gray" => (s === "past_due" ? "amber" : s === "canceled" ? "red" : "gray");

/** "paying" is MRR above 0, Revenue's active customers: Active, and Past due for its first 30 days. */
export type StatusFilter = "all" | "paying" | CustomerStatus;
export const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "paying", label: "Paying" },
  ...(Object.keys(STATUS_LABEL) as CustomerStatus[]).map((value) => ({ value, label: STATUS_LABEL[value] })),
];
/** A customer's own page. */
export const customerPath = (source: string, id: string) => `/customers/${source}/${encodeURIComponent(id)}`;

export type Sort = "mrr" | "newest" | "name";
export const SORTS: { value: Sort; label: string }[] = [
  { value: "mrr", label: "MRR" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name" },
];

/** A choice in the address (?status=, ?sort=) when it's one of the options, else the first. */
export const optionFrom = <T extends string>(search: string, key: string, options: { value: T }[]): T => options.find((o) => o.value === new URLSearchParams(search).get(key))?.value ?? options[0]!.value;

export type CustomerRow = { source_id: string; customer_id: string; name: string | null; email: string | null; since: string | null; mrr: number; status: CustomerStatus; plans: string[] };
export type CustomerList = { total: number; mrr: number; rows: CustomerRow[] };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const list = (v: unknown) => (Array.isArray(v) ? v.filter(isObj) : []);
const text = (v: unknown) => (typeof v === "string" && v ? v : null);
const time = (v: unknown) => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);

function parseRow(r: unknown): CustomerRow | null {
  if (!isObj(r) || !text(r.source_id) || !text(r.customer_id) || !(String(r.status) in STATUS_LABEL)) return null;
  const mrr = num(r.mrr);
  if (mrr == null) return null;
  return {
    source_id: String(r.source_id),
    customer_id: String(r.customer_id),
    name: text(r.name),
    email: text(r.email),
    since: isDay(r.since) ? r.since : null,
    mrr,
    status: r.status as CustomerStatus,
    plans: Array.isArray(r.plans) ? r.plans.filter((p): p is string => typeof p === "string") : [],
  };
}

/** customer_list's answer, checked. Null when it isn't one (someone just removed from the workspace). */
export function parseCustomers(v: unknown): CustomerList | null {
  if (!isObj(v) || num(v.total) == null || num(v.mrr) == null) return null;
  return { total: num(v.total)!, mrr: num(v.mrr)!, rows: list(v.rows).flatMap((r) => parseRow(r) ?? []) };
}

export type EventKind = FeedKind | "payment";
export const eventLabel = (k: EventKind) => (k === "payment" ? "Payment" : FEED_LABEL[k]);
export const eventTone = (k: EventKind) => (k === "payment" ? "gray" : feedTone(k));
export type CustomerEvent = { id: string; kind: EventKind; at: string; amount: number; currency: string; original_amount: number; original_currency: string };
export type CustomerSubscription = { id: string; status: string; paused: boolean; start: string | null; trial_end: string | null; period_end: string | null; cancel_at: string | null; ended_at: string | null; plans: { name: string; quantity: number }[] };
export type MrrDay = { from: string; to: string | null; mrr: number };
/** visitor and source are who they were on the team's website and what first brought them, null when nobody matched. */
export type Profile = CustomerRow & { visitor: string | null; source: string | null; subscriptions: CustomerSubscription[]; days: MrrDay[]; paid: { currency: string; amount: number }[]; events: CustomerEvent[] };

/** customer_profile's answer, checked; a malformed part drops out rather than drawing a broken line. */
export function parseProfile(v: unknown): Profile | null {
  const row = parseRow(v);
  if (!row || !isObj(v)) return null;
  return {
    ...row,
    visitor: text(v.visitor),
    source: text(v.source),
    subscriptions: list(v.subscriptions).flatMap((s) =>
      text(s.id) && text(s.status)
        ? [
            {
              id: String(s.id),
              status: String(s.status),
              paused: s.paused === true,
              start: time(s.start),
              trial_end: time(s.trial_end),
              period_end: time(s.period_end),
              cancel_at: time(s.cancel_at),
              ended_at: time(s.ended_at),
              plans: list(s.plans).flatMap((p) => (text(p.name) ? [{ name: String(p.name), quantity: num(p.quantity) ?? 1 }] : [])),
            },
          ]
        : [],
    ),
    days: list(v.days).flatMap((d) => (isDay(d.from) && (d.to == null || isDay(d.to)) && num(d.mrr) != null ? [{ from: d.from, to: (d.to as string | null) ?? null, mrr: num(d.mrr)! }] : [])),
    paid: list(v.paid).flatMap((p) => (text(p.currency) && num(p.amount) != null ? [{ currency: String(p.currency), amount: num(p.amount)! }] : [])),
    events: list(v.events).flatMap((e) => {
      const [amount, original] = [num(e.amount), num(e.original_amount)];
      if (!text(e.id) || !time(e.at) || !text(e.currency) || !text(e.original_currency) || amount == null || original == null || !(e.kind === "payment" || String(e.kind) in FEED_LABEL)) return [];
      return [{ id: String(e.id), kind: e.kind as EventKind, at: String(e.at), amount, currency: String(e.currency), original_amount: original, original_currency: String(e.original_currency) }];
    }),
  };
}

/** One line for where a subscription stands, with its day: "Renews Jan 10, 2027", "Cancels ...", "Ended ...". */
export function subscriptionLine(s: CustomerSubscription): string {
  const [word, at] = s.ended_at
    ? ["Ended", s.ended_at]
    : s.cancel_at
      ? ["Cancels", s.cancel_at]
      : s.status === "trialing"
        ? ["Trial ends", s.trial_end]
        : s.status === "active" && !s.paused
          ? ["Renews", s.period_end]
          : ["Started", s.start];
  return at ? `${word} ${fmtDate(at)}` : "";
}

/** Stripe's own word for a subscription's state, as a tag. */
export function subscriptionTag(s: CustomerSubscription): { label: string; tone: "red" | "amber" | "gray" } {
  if (s.ended_at || s.status === "canceled") return { label: "Canceled", tone: "red" };
  if (s.paused || s.status === "paused") return { label: "Paused", tone: "gray" };
  if (s.status === "active") return { label: "Active", tone: "gray" };
  if (s.status === "trialing") return { label: "Trialing", tone: "gray" };
  if (s.status === "past_due" || s.status === "unpaid") return { label: "Past due", tone: "amber" };
  return { label: "Incomplete", tone: "gray" };
}

/** Their MRR at the end of each period from their first day through today, in whole currency units, for the chart. */
export function mrrPoints(days: MrrDay[], today: string, interval: Interval, currency: string): Point[] {
  if (!days.length) return [];
  const out: Point[] = [];
  for (let p = periodStart(days[0]!.from, interval); p <= today; p = addDays(periodEnd(p, interval), 1)) {
    const end = periodEnd(p, interval);
    const at = end < today ? end : today;
    out.push({ period: p, value: fromMinor(days.find((d) => d.from <= at && (d.to == null || d.to > at))?.mrr ?? 0, currency) });
  }
  return out;
}

/** The export: every customer that matches, one a line. */
export function customersCsv(rows: CustomerRow[], currency: string): string {
  const code = currency.toUpperCase();
  return toCsv(
    ["Name", "Email", "Customer ID", "Status", "Plans", `MRR (${code})`, "Customer since"],
    rows.map((r) => [r.name, r.email, r.customer_id, STATUS_LABEL[r.status], r.plans.join(", "), fmtMoneyExact(fromMinor(r.mrr, code), code), r.since ? fmtDate(localDay(r.since)) : null]),
  );
}
