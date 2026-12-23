// The answers of company_list and company_profile (016_plans.sql), checked, and the words the Companies screens use for
// them (docs/plans.md). Pure, so the tests run it directly.

import { countryName } from "../lib/format.ts";

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === "string" && v ? v : null);
const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);
const when = (v: unknown): string | null => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);
const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : []);

export type CompanyShow = "all" | "ready" | "watched";
export const COMPANY_SHOWS: { value: CompanyShow; label: string }[] = [
  { value: "all", label: "All" },
  { value: "ready", label: "Ready to buy" },
  { value: "watched", label: "Watching" },
];

export type Business = { id: string; domain: string; name: string | null; industry: string | null; size: string | null; city: string | null; country: string | null };
export type CompanyRow = Business & { score: number; people: number; visits: number; pageviews: number; source: string; first_seen: string; last_seen: string; customers: number; mrr: number; watched: boolean };

const business = (r: Obj): Business | null =>
  str(r.id) && str(r.domain) ? { id: str(r.id)!, domain: str(r.domain)!, name: str(r.name), industry: str(r.industry), size: str(r.size), city: str(r.city), country: str(r.country) } : null;

export function parseCompanies(rows: unknown): CompanyRow[] {
  return list(rows).flatMap((r): CompanyRow[] => {
    const b = business(r);
    if (!b || !when(r.first_seen) || !when(r.last_seen)) return [];
    return [{ ...b, score: num(r.score), people: num(r.people), visits: num(r.visits), pageviews: num(r.pageviews), source: str(r.source) ?? "Direct", first_seen: when(r.first_seen)!, last_seen: when(r.last_seen)!, customers: num(r.customers), mrr: num(r.mrr), watched: r.watched === true }];
  });
}

export const companyName = (c: { name: string | null; domain: string }) => c.name ?? c.domain;
/** "51-200" as people read it, with a real dash. */
export const sizeRange = (size: string | null) => size?.replace("-", "–") ?? null;
export const sizeText = (size: string | null) => (size ? `${sizeRange(size)} people` : null);
export const placeText = (c: Pick<Business, "city" | "country">) => [c.city, c.country && /^[A-Z]{2}$/.test(c.country) ? countryName(c.country) : c.country].filter(Boolean).join(", ") || null;

export const READY = 60;
export const ENGAGED = 30;
/** How far along a company is. One that pays is a customer, whatever its score. */
export function stageOf(score: number, customers: number): { label: string; tone: "gray" | "brand" } {
  if (customers > 0) return { label: "Customer", tone: "gray" };
  if (score >= READY) return { label: "Ready to buy", tone: "brand" };
  return { label: score >= ENGAGED ? "Interested" : "Just looking", tone: "gray" };
}

/** What earns points in company_points, in words. */
const REASONS: Record<string, string> = {
  ask: "Asked for a demo or a call",
  goal: "Reached a goal",
  demo: "Opened a demo page",
  pricing: "Looked at pricing",
  people: "More than one person came",
  compare: "Compared you with others",
  return: "Came back on another day",
  ai: "Found you through an AI answer",
  read: "Read other pages",
};
export type Reason = { rule: string; label: string; times: number; points: number };

export type CompanyProfileView = Business & {
  watched: boolean; score: number; first_seen: string; last_seen: string; visits: number; pageviews: number; source: string; channel: string; peopleCount: number; reasons: Reason[];
  pages: { path: string; views: number; last_seen: string }[];
  people: { id: string; person: boolean; name: string | null; email: string | null; user_id: string | null; source: string; sessions: number; pageviews: number; last_seen: string }[];
  customers: { customer_id: string; name: string | null; email: string | null; mrr: number }[];
};
export function parseCompany(v: unknown): CompanyProfileView | null {
  const b = isObj(v) ? business(v) : null;
  if (!b || !isObj(v)) return null;
  const now = new Date(0).toISOString();
  const reasons = list(v.reasons).flatMap((r) => (REASONS[String(r.rule)] ? [{ rule: String(r.rule), label: REASONS[String(r.rule)]!, times: num(r.times), points: num(r.points) }] : []));
  return {
    ...b, watched: v.watched === true, score: Math.min(100, reasons.reduce((a, r) => a + r.points, 0)), first_seen: when(v.first_seen) ?? now, last_seen: when(v.last_seen) ?? now,
    visits: num(v.visits), pageviews: num(v.pageviews), source: str(v.source) ?? "Direct", channel: str(v.channel) ?? "Direct", peopleCount: num(v.people_count), reasons,
    pages: list(v.pages).filter((p) => str(p.path) && when(p.last_seen)).map((p) => ({ path: str(p.path)!, views: num(p.views), last_seen: when(p.last_seen)! })),
    people: list(v.people).filter((p) => str(p.id) && when(p.last_seen)).map((p) => ({ id: str(p.id)!, person: p.person === true, name: str(p.name), email: str(p.email), user_id: str(p.user_id), source: str(p.source) ?? "Direct", sessions: num(p.sessions), pageviews: num(p.pageviews), last_seen: when(p.last_seen)! })),
    customers: list(v.customers).filter((c) => str(c.customer_id)).map((c) => ({ customer_id: str(c.customer_id)!, name: str(c.name), email: str(c.email), mrr: num(c.mrr) })),
  };
}
