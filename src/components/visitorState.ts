import { FEED_LABEL, feedTone, type FeedKind } from "./sourceState.ts";

// The answers of the read functions in 011_visitors.sql, checked: anything malformed drops out rather than drawing a
// broken row. Money stays in minor units until a screen formats it.

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);
const when = (v: unknown): string | null => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);

export type Site = { id: string; key: string; domain: string; last_event_at: string | null; limited_at: string | null };
export const SITE_COLUMNS = "id, key, domain, last_event_at, limited_at";
export function parseSites(rows: unknown): Site[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r): Site[] => (isObj(r) && str(r.id) && str(r.key) && str(r.domain) ? [{ id: str(r.id)!, key: str(r.key)!, domain: str(r.domain)!, last_event_at: when(r.last_event_at), limited_at: when(r.limited_at) }] : []));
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

/** What to call someone: their name, email or id at the site, else "Visitor 3f9a". */
export const visitorName = (v: { id: string; name?: string | null; email?: string | null; user_id?: string | null }) => v.name ?? v.email ?? v.user_id ?? `Visitor ${v.id.slice(0, 4)}`;

export type Profile = {
  id: string; person: { user_id: string; email: string | null; name: string | null; traits: [string, string][] } | null; domain: string;
  first_seen: string; channel: string; source: string; medium: string | null; campaign: string | null; landing: string;
  last: { seen: string; channel: string; source: string } | null; sessions: number; pageviews: number;
  browsers: { id: string; device: string | null; browser: string | null; os: string | null; country: string | null; last_seen: string }[];
  customers: { customer_id: string; name: string | null; email: string | null; method: "checkout" | "email"; attributed: boolean; mrr: number; canceled: boolean }[];
};
export function parseProfile(v: unknown): Profile | null {
  if (!isObj(v) || !str(v.id) || !when(v.first_seen)) return null;
  const p = isObj(v.person) && str(v.person.user_id) ? v.person : null;
  const last = isObj(v.last) && when(v.last.seen) ? v.last : null;
  return {
    id: str(v.id)!,
    person: p ? { user_id: str(p.user_id)!, email: str(p.email), name: str(p.name), traits: isObj(p.traits) ? Object.entries(p.traits).filter((t): t is [string, string] => typeof t[1] === "string") : [] } : null,
    domain: str(v.domain) ?? "", first_seen: when(v.first_seen)!, channel: str(v.channel) ?? "Direct", source: str(v.source) ?? "Direct", medium: str(v.medium), campaign: str(v.campaign), landing: str(v.landing) ?? "/",
    last: last ? { seen: when(last.seen)!, channel: str(last.channel) ?? "Direct", source: str(last.source) ?? "Direct" } : null,
    sessions: num(v.sessions), pageviews: num(v.pageviews),
    browsers: (Array.isArray(v.browsers) ? v.browsers : []).filter(isObj).filter((b) => str(b.id) && when(b.last_seen)).map((b) => ({ id: str(b.id)!, device: str(b.device), browser: str(b.browser), os: str(b.os), country: str(b.country), last_seen: when(b.last_seen)! })),
    customers: (Array.isArray(v.customers) ? v.customers : []).filter(isObj).filter((c) => str(c.customer_id)).map((c) => ({ customer_id: str(c.customer_id)!, name: str(c.name), email: str(c.email), method: c.method === "checkout" ? "checkout" : "email", attributed: c.attributed === true, mrr: num(c.mrr), canceled: c.canceled === true })),
  };
}

/** A customer's tag: still one, or gone. Someone on a trial or a free plan hasn't canceled. */
export const customerTag = (customers: { mrr: number; canceled: boolean }[]): { label: string; tone: "green" | "red" } | null =>
  !customers.length ? null : customers.some((c) => c.canceled) && !customers.some((c) => c.mrr > 0) ? { label: "Canceled", tone: "red" } : { label: "Customer", tone: "green" };

/** How a Stripe customer was matched, in words. */
export const MATCH_LABEL = { checkout: "Matched by checkout", email: "Matched by email" } as const;

export type StepKind = FeedKind | "pageview" | "goal" | "identify";
export type Step = { id: string; at: string; kind: StepKind; label: string; tone: "green" | "red" | "amber" | "gray" | "brand"; text: string; source: string | null; props: [string, string][]; amount: number | null; currency: string };
export function parseJourney(rows: unknown): Step[] {
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r): Step[] => {
    if (!isObj(r) || !str(r.id) || !when(r.at)) return [];
    const kind = String(r.kind);
    const base = { id: str(r.id)!, at: when(r.at)!, source: str(r.source), props: isObj(r.props) ? Object.entries(r.props).filter((t): t is [string, string] => typeof t[1] === "string") : [], amount: null, currency: "usd" };
    if (kind === "pageview") return [{ ...base, kind, label: "Page", tone: "gray", text: str(r.path) ?? "/" }];
    if (kind === "goal") return [{ ...base, kind, label: "Goal", tone: "brand", text: str(r.name) ?? "" }];
    if (kind === "identify") return [{ ...base, kind, label: "Identified", tone: "brand", text: str(r.path) ?? "/" }];
    if (!(kind in FEED_LABEL)) return [];
    return [{ ...base, kind: kind as FeedKind, label: FEED_LABEL[kind as FeedKind], tone: feedTone(kind as FeedKind), text: "Stripe", amount: num(r.amount), currency: str(r.currency) ?? "usd" }];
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

/** The three known rows with the most MRR, or none when fewer than three bring any. */
export function podium(rows: ChannelRow[]): ChannelRow[] {
  const paid = rows.filter((r) => r.known && r.label !== "None" && r.mrr > 0).sort((a, b) => b.mrr - a.mrr);
  return paid.length < 3 ? [] : paid.slice(0, 3);
}

/** The same script for a Next.js layout, where React would trip over the plain one's braces. */
export const nextScript = (app: string, key: string) =>
  `import Script from "next/script"\n\n<Script id="pulsearr">\n  {\`window.pulsearr=window.pulsearr||function(){(pulsearr.q=pulsearr.q||[]).push(arguments)}\`}\n</Script>\n<Script data-site="${key}" src="${app}/js/pulse.js" />`;

/** The code a website needs, for its key and where PulseARR runs. */
export const snippets = (app: string, key: string): { label: string; code: string }[] => [
  { label: "Every page, inside the head", code: `<script>window.pulsearr=window.pulsearr||function(){(pulsearr.q=pulsearr.q||[]).push(arguments)}</script>\n<script defer data-site="${key}" src="${app}/js/pulse.js"></script>` },
  { label: "After someone signs up or signs in", code: `pulsearr("identify", {\n  user_id: user.id,\n  email: user.email,\n  name: user.name\n})` },
  { label: "Stripe Checkout, on your server", code: `subscription_data: {\n  metadata: { pulsearr_visitor_id: cookies.pulsearr_visitor_id }\n}` },
  { label: "Only if you ask for cookie consent", code: `<script defer data-consent="wait" data-site="${key}" src="${app}/js/pulse.js"></script>\n\n// When they accept\npulsearr("consent")\n\n// When they change their mind\npulsearr("revoke")` },
];
