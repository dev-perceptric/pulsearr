import { PLAN_NAMES, readPick, type Every, type PlanId } from "./plans.ts";

// What /api/billing/plan says about a workspace, read by the screens (usePlan.ts). Pure, so the tests run it directly.

export type PlanState = "open" | "trial" | "free" | "paid" | "ended";
export type PlanStatus = {
  /** Plans are for sale. Off means everything is open and no screen mentions them. */
  billing: boolean;
  /** This server can name companies. */
  companies: boolean;
  state: PlanState;
  /** This workspace's plan names companies. */
  names: boolean;
  trialEndsAt: string | null;
  plan: PlanId | null;
  every: Every | null;
  /** Null when there's no monthly limit: billing is off, a trial, or the free plan. */
  eventsLimit: number | null;
  events: number;
  /** The free plan's events, counted in all and not by month, and how many are used. */
  freeEvents: number;
  freeUsed: number;
  namedLimit: number;
  named: number;
  /** Stripe's own word for the subscription. */
  status: string | null;
  periodEnd: string | null;
  endsAt: string | null;
  /** They have a page on Stripe with their card and invoices. */
  manage: boolean;
  on: boolean;
  europe: boolean;
};

type Obj = Record<string, unknown>;
const text = (v: unknown) => (typeof v === "string" && v ? v : null);
const count = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** plan_usage()'s answer, with what this server has on. */
export function planStatus(row: Obj, server: { billing: boolean; companies: boolean }): PlanStatus {
  const state: PlanState = !server.billing ? "open" : row.state === "trial" || row.state === "free" || row.state === "paid" || row.state === "ended" ? row.state : "open";
  const paid = state === "paid";
  return {
    ...server,
    state,
    names: server.billing ? row.names === true : true,
    trialEndsAt: text(row.trial_ends_at),
    plan: row.plan === "analytics" || row.plan === "companies" ? row.plan : null,
    every: row.every === "month" || row.every === "year" ? row.every : null,
    eventsLimit: paid ? count(row.events_limit) : null,
    events: count(row.events),
    freeEvents: count(row.free_events),
    freeUsed: count(row.free_used),
    namedLimit: count(row.companies_limit),
    named: count(row.companies),
    status: text(row.status),
    periodEnd: text(row.period_end),
    endsAt: text(row.ends_at),
    manage: server.billing && text(row.customer_id) !== null && text(row.subscription_id) !== null,
    on: row.companies_on === true,
    europe: row.companies_europe === true,
  };
}

/** What they pay for now, or null. */
export const currentPick = (s: PlanStatus) => (s.state === "paid" ? readPick({ plan: s.plan, events: s.eventsLimit, every: s.every }) : null);
/** On the free plan, or done with it without a trial or a plan since. */
export const onFree = (s: PlanStatus) => s.state === "free" || (s.state === "ended" && !s.status && !s.trialEndsAt);
export const planName = (s: PlanStatus) => (s.state === "paid" && s.plan ? PLAN_NAMES[s.plan] : s.state === "trial" ? "Free trial" : onFree(s) ? "Free" : "No plan");
/** The companies screens are there: the server can, and the plan does. */
export const hasCompanies = (s: PlanStatus | null) => !!s && s.companies && s.names;
/** Whole days left, counting the one it ends on. */
export const daysLeft = (until: string, now = Date.now()) => Math.max(0, Math.ceil((Date.parse(until) - now) / 86_400_000));
