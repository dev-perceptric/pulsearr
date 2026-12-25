import { aliasOf } from "./critters.ts";
import { FEED_LABEL, feedTone, type FeedKind } from "./sourceState.ts";

// The answers of the read functions in 011_visitors.sql, checked: anything malformed drops out rather than drawing a
// broken row. Money stays in minor units until a screen formats it.

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);
const when = (v: unknown): string | null => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);

export type Site = { id: string; key: string; domain: string; last_event_at: string | null; limited_at: string | null; has_languages: boolean };
export const SITE_COLUMNS = "id, key, domain, last_event_at, limited_at, has_languages";
export function parseSites(rows: unknown): Site[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r): Site[] => (isObj(r) && str(r.id) && str(r.key) && str(r.domain) ? [{ id: str(r.id)!, key: str(r.key)!, domain: str(r.domain)!, last_event_at: when(r.last_event_at), limited_at: when(r.limited_at), has_languages: r.has_languages === true }] : []));
}

/** A website's state in Settings: over its daily limit in the last day, heard from in the last two, quiet, or new. */
export function siteStatus(s: Site, now = Date.now()): { label: string; tone: "green" | "amber" | "gray" } {
  const ago = (t: string | null) => (t ? (now - Date.parse(t)) / 86_400_000 : Infinity);
  if (ago(s.limited_at) < 1) return { label: "Over the daily limit", tone: "amber" };
  if (!s.last_event_at) return { label: "Waiting for the first visit", tone: "gray" };
  return ago(s.last_event_at) < 2 ? { label: "Live", tone: "green" } : { label: "No recent visits", tone: "amber" };
}

export type Show = "all" | "identified" | "customers";
export const SHOWS: { value: Show; label: string }[] = [
  { value: "all", label: "All" },
  { value: "identified", label: "Identified" },
  { value: "customers", label: "Customers" },
];

export type VisitorRow = {
  id: string; person: boolean; name: string | null; email: string | null; user_id: string | null; channel: string; source: string; landing: string;
  first_seen: string; last_seen: string; sessions: number; pageviews: number; customers: number; mrr: number;
  /** Paid before, pays nothing now. */
  canceled: boolean;
};
export function parseVisitors(rows: unknown): VisitorRow[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r): VisitorRow[] => {
    if (!isObj(r) || !str(r.id) || !when(r.first_seen) || !when(r.last_seen)) return [];
    return [{
      id: str(r.id)!, person: r.person === true, name: str(r.name), email: str(r.email), user_id: str(r.user_id), channel: str(r.channel) ?? "Direct", source: str(r.source) ?? "Direct", landing: str(r.landing) ?? "/",
      first_seen: when(r.first_seen)!, last_seen: when(r.last_seen)!, sessions: num(r.sessions), pageviews: num(r.pageviews), customers: num(r.customers), mrr: num(r.mrr), canceled: r.canceled === true,
    }];
  });
}

type Named = { id: string; name?: string | null; email?: string | null; user_id?: string | null };
/** Nobody told us who they are, so they go by a made-up name (`critters.ts`). */
export const isAnonymous = (v: Named) => !v.name && !v.email && !v.user_id;
/** What to call someone: their name, email or id at the site, else "Calm Otter". */
export const visitorName = (v: Named) => v.name || v.email || v.user_id || aliasOf(v.id).name;

export type Profile = {
  id: string; person: { user_id: string; email: string | null; name: string | null; traits: [string, string][] } | null; domain: string;
  /** The company whose network they came from. */
  company: { id: string; name: string } | null;
  first_seen: string; channel: string; source: string; medium: string | null; campaign: string | null; landing: string;
  last: { seen: string; channel: string; source: string } | null; sessions: number; pageviews: number;
  browsers: { id: string; device: string | null; browser: string | null; os: string | null; country: string | null; language: string | null; last_seen: string }[];
  customers: { customer_id: string; name: string | null; email: string | null; method: "checkout" | "email"; attributed: boolean; mrr: number; canceled: boolean }[];
};
export function parseProfile(v: unknown): Profile | null {
  if (!isObj(v) || !str(v.id) || !when(v.first_seen)) return null;
  const p = isObj(v.person) && str(v.person.user_id) ? v.person : null;
  const last = isObj(v.last) && when(v.last.seen) ? v.last : null;
  return {
    id: str(v.id)!,
    person: p ? { user_id: str(p.user_id)!, email: str(p.email), name: str(p.name), traits: isObj(p.traits) ? Object.entries(p.traits).filter((t): t is [string, string] => typeof t[1] === "string") : [] } : null,
    company: isObj(v.company) && str(v.company.id) && str(v.company.domain) ? { id: str(v.company.id)!, name: str(v.company.name) ?? str(v.company.domain)! } : null,
    domain: str(v.domain) ?? "", first_seen: when(v.first_seen)!, channel: str(v.channel) ?? "Direct", source: str(v.source) ?? "Direct", medium: str(v.medium), campaign: str(v.campaign), landing: str(v.landing) ?? "/",
    last: last ? { seen: when(last.seen)!, channel: str(last.channel) ?? "Direct", source: str(last.source) ?? "Direct" } : null,
    sessions: num(v.sessions), pageviews: num(v.pageviews),
    browsers: (Array.isArray(v.browsers) ? v.browsers : []).filter(isObj).filter((b) => str(b.id) && when(b.last_seen)).map((b) => ({ id: str(b.id)!, device: str(b.device), browser: str(b.browser), os: str(b.os), country: str(b.country), language: str(b.language), last_seen: when(b.last_seen)! })),
    customers: (Array.isArray(v.customers) ? v.customers : []).filter(isObj).filter((c) => str(c.customer_id)).map((c) => ({ customer_id: str(c.customer_id)!, name: str(c.name), email: str(c.email), method: c.method === "checkout" ? "checkout" : "email", attributed: c.attributed === true, mrr: num(c.mrr), canceled: c.canceled === true })),
  };
}

/** A customer's tag: still one, or gone. Someone on a trial or a free plan hasn't canceled. */
export const customerTag = (customers: { mrr: number; canceled: boolean }[]): { label: string; tone: "gray" | "red" } | null =>
  !customers.length ? null : customers.some((c) => c.canceled) && !customers.some((c) => c.mrr > 0) ? { label: "Canceled", tone: "red" } : { label: "Customer", tone: "gray" };

/** How a Stripe customer was matched, in words. */
export const MATCH_LABEL = { checkout: "Matched by checkout", email: "Matched by email" } as const;

export type StepKind = FeedKind | "pageview" | "goal" | "identify" | "link";
export type Step = { id: string; at: string; kind: StepKind; label: string; tone: "red" | "amber" | "gray" | "brand"; text: string; source: string | null; props: [string, string][]; amount: number | null; currency: string };
export function parseJourney(rows: unknown): Step[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r): Step[] => {
    if (!isObj(r) || !str(r.id) || !when(r.at)) return [];
    const kind = String(r.kind);
    const base = { id: str(r.id)!, at: when(r.at)!, source: str(r.source), props: isObj(r.props) ? Object.entries(r.props).filter((t): t is [string, string] => typeof t[1] === "string") : [], amount: null, currency: "usd" };
    if (kind === "pageview") return [{ ...base, kind, label: "Page", tone: "gray", text: str(r.path) ?? "/" }];
    if (kind === "goal") return [{ ...base, kind, label: "Goal", tone: "gray", text: str(r.name) ?? "" }];
    if (kind === "link") return [{ ...base, kind, label: "Link", tone: "gray", text: base.props[0]?.[1] ?? "", props: [] }];
    if (kind === "identify") return [{ ...base, kind, label: "Identified", tone: "gray", text: str(r.path) ?? "/" }];
    if (!(kind in FEED_LABEL)) return [];
    return [{ ...base, kind: kind as FeedKind, label: FEED_LABEL[kind as FeedKind], tone: kind === "signup" || kind === "reactivation" ? "brand" : feedTone(kind as FeedKind), text: "Stripe", amount: num(r.amount), currency: str(r.currency) ?? "usd" }];
  });
}

export type By = "channel" | "source" | "campaign" | "landing";
export const BYS: { value: By; label: string }[] = [
  { value: "channel", label: "Channel" },
  { value: "source", label: "Source" },
  { value: "campaign", label: "Campaign" },
  { value: "landing", label: "First page" },
];
/** `visitors` is null when the range goes back past the visitors still kept. */
export type ChannelRow = { label: string; known: boolean; visitors: number | null; people: number; customers: number; new_mrr: number; churned_mrr: number; mrr: number };
export function parseChannels(rows: unknown): ChannelRow[] {
  if (!Array.isArray(rows)) return [];
  return rows.filter(isObj).map((r) => ({
    label: r.known === true ? (str(r.label) ?? "None") : "Unknown", known: r.known === true,
    visitors: r.visitors == null ? null : num(r.visitors), people: num(r.people), customers: num(r.customers), new_mrr: num(r.new_mrr), churned_mrr: num(r.churned_mrr), mrr: num(r.mrr),
  }));
}
export type ChannelTotal = Omit<ChannelRow, "label" | "known">;
export const channelTotal = (rows: ChannelRow[]): ChannelTotal =>
  rows.reduce<ChannelTotal>(
    (a, r) => ({
      visitors: a.visitors == null || r.visitors == null ? null : a.visitors + r.visitors,
      people: a.people + r.people, customers: a.customers + r.customers, new_mrr: a.new_mrr + r.new_mrr, churned_mrr: a.churned_mrr + r.churned_mrr, mrr: a.mrr + r.mrr,
    }),
    { visitors: 0, people: 0, customers: 0, new_mrr: 0, churned_mrr: 0, mrr: 0 },
  );

/** The row's own value, for its picture. Null for None and Unknown. */
export const valueOf = (r: { label: string; known: boolean }) => (r.known && r.label !== "None" ? r.label : null);

/** How far into a customer's life "Who stays" looks. */
export const AGES = [1, 3, 6, 12] as const;
export type Age = (typeof AGES)[number];
/** Customers who started at least that long ago: how many, how many were still paying, and their money (minor units). */
export type Aged = { old: number; kept: number; start_mrr: number; mrr: number; earned: number };
export type QualityRow = { label: string; known: boolean; customers: number; after: Record<Age, Aged> };
/** Under this many customers, one of them leaving moves the numbers too much to rank a channel by. */
export const ENOUGH = 5;

const aged = (v: unknown): Aged => {
  const o = isObj(v) ? v : {};
  return { old: num(o.old), kept: num(o.kept), start_mrr: num(o.start_mrr), mrr: num(o.mrr), earned: num(o.earned) };
};
/** channel_quality's rows (031_channel_quality.sql), checked. */
export function parseQuality(v: unknown): QualityRow[] {
  if (!Array.isArray(v)) return [];
  return v.filter(isObj).map((r) => {
    const after = isObj(r.after) ? r.after : {};
    return { label: r.known === true ? (str(r.label) ?? "None") : "Unknown", known: r.known === true, customers: num(r.customers), after: Object.fromEntries(AGES.map((a) => [a, aged(after[a])])) as Record<Age, Aged> };
  });
}
/** What one customer's MRR added up to over that time. Null when nobody has been here that long. */
export const worth = (a: Aged): number | null => (a.old ? a.earned / a.old : null);
/** Where to start: three months say more than one, once two places have had enough customers for that long. */
export const firstAge = (rows: QualityRow[]): Age => (rows.filter((r) => r.known && r.after[3].old >= ENOUGH).length > 1 ? 3 : 1);
/** Best first. After them the ones with too few customers to rank, then the customers nobody saw arrive. */
export function rankQuality(rows: QualityRow[], age: Age): QualityRow[] {
  const group = (r: QualityRow) => (!r.known ? 2 : r.after[age].old < ENOUGH ? 1 : 0);
  return [...rows].sort((a, b) => group(a) - group(b) || (group(a) === 0 ? worth(b.after[age])! - worth(a.after[age])! : b.after[age].old - a.after[age].old) || b.customers - a.customers || (a.label < b.label ? -1 : 1));
}
export const qualityTotal = (rows: QualityRow[], age: Age): { customers: number } & Aged =>
  rows.reduce(
    (t, r) => {
      const a = r.after[age];
      return { customers: t.customers + r.customers, old: t.old + a.old, kept: t.kept + a.kept, start_mrr: t.start_mrr + a.start_mrr, mrr: t.mrr + a.mrr, earned: t.earned + a.earned };
    },
    { customers: 0, old: 0, kept: 0, start_mrr: 0, mrr: 0, earned: 0 },
  );
