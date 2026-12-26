// What PulseARR costs: two plans, each priced by how many events a team's websites send in a month. The one list behind
// the pricing page (homepage/), Settings → Plan, and what Stripe charges (src/lib/billing.ts). Prices are whole dollars.

export type PlanId = "analytics" | "companies";
export type Every = "month" | "year";
/** `companies` is the price of the second plan, and `named` how many companies it names in a month. */
export type Size = { short: string; events: number; analytics: number; companies: number; named: number };

export const SIZES: readonly Size[] = [
  { short: "10K", events: 10_000, analytics: 9, companies: 29, named: 500 },
  { short: "100K", events: 100_000, analytics: 19, companies: 49, named: 2_000 },
  { short: "200K", events: 200_000, analytics: 29, companies: 69, named: 4_000 },
  { short: "500K", events: 500_000, analytics: 49, companies: 99, named: 10_000 },
  { short: "1M", events: 1_000_000, analytics: 69, companies: 149, named: 20_000 },
];
export const PLAN_NAMES: Record<PlanId, string> = { analytics: "Analytics", companies: "Analytics + Companies" };

/** Every workspace starts free: this many events in all, whatever the month, with everything in Analytics on one website. */
export const FREE_EVENTS = 2_500;
/** Teams that were here before plans also get this long with everything first, as we told them. */
export const TRIAL_DAYS = 14;
/** Companies a trial can name: as many as the smallest paid size. */
export const TRIAL_NAMED = SIZES[0]!.named;
export const HELLO = "hello@perceptric.com";

/** A month's price when a year is paid at once: 20% off, in whole dollars. */
export const yearly = (month: number) => Math.round(month * 0.8);

export type Choice = { plan: PlanId; events: number; every: Every };
export const sizeOf = (events: number) => SIZES.find((s) => s.events === events) ?? null;
/** Dollars a month, however it's paid. */
export const monthly = (p: Choice) => {
  const price = sizeOf(p.events)![p.plan];
  return p.every === "year" ? yearly(price) : price;
};
/** Cents taken each time: every month, or once a year. */
export const cents = (p: Choice) => monthly(p) * (p.every === "year" ? 12 : 1) * 100;
/** Companies named a month; 0 for Analytics alone. */
export const namedIn = (p: Choice) => (p.plan === "companies" ? sizeOf(p.events)!.named : 0);

/** A choice that came from outside, or null when it isn't one we sell. */
export function readPick(v: unknown): Choice | null {
  if (typeof v !== "object" || v === null) return null;
  const { plan, events, every } = v as Record<string, unknown>;
  if ((plan !== "analytics" && plan !== "companies") || (every !== "month" && every !== "year") || typeof events !== "number" || !sizeOf(events)) return null;
  return { plan, events, every };
}

/** Every choice we sell: 2 plans, 5 sizes, monthly and yearly. */
export const PICKS: readonly Choice[] = (["analytics", "companies"] as const).flatMap((plan) => SIZES.flatMap((s) => (["month", "year"] as const).map((every) => ({ plan, events: s.events, every }))));

/** A price's name in Stripe. It carries the amount, so a new price never changes what someone already pays. */
export const priceKey = (p: Choice) => `pulsearr_${p.plan}_${p.events}_${p.every}_${cents(p)}`;
/** Which plan a Stripe price is, by its name, at today's price or an older one. */
export function pickOfKey(key: unknown): Choice | null {
  const m = typeof key === "string" ? /^pulsearr_(analytics|companies)_(\d+)_(month|year)_\d+$/.exec(key) : null;
  return m ? readPick({ plan: m[1], events: Number(m[2]), every: m[3] }) : null;
}
