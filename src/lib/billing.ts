import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { appUrl, billingKey } from "./env.ts";
import { cents, namedIn, pickOfKey, PICKS, PLAN_NAMES, priceKey, sizeOf, type Choice, type PlanId } from "./plans.ts";
import { retryResult } from "./retry.ts";
import { HttpError } from "./serverAuth.ts";
import { stripeClient, StripeError, type StripeClient, type StripeList } from "./stripe/client.ts";

// What PulseARR charges its own customers (docs/plans.md), on our own Stripe account. Nothing here touches the
// accounts customers connect. Cards are only ever typed on Stripe's pages:
//
//   choosePlan()     where to send someone who picked a plan: Checkout for a first payment, or Stripe's confirm page,
//                    which shows the exact amount, for a change
//   manageUrl()      Stripe's page for the card, invoices and canceling
//   syncCustomer()   asks Stripe what a customer has now and keeps the answer. The webhook, the way back from Checkout and
//                    the Plan page all come here, so an event sent twice or late can't leave a wrong plan
//
// The products and prices are made on Stripe the first time they're needed, from plans.ts.

/** Has the portal's trial_update_behavior, which the version the sync is pinned to (2024-06-20) doesn't. */
export const BILLING_VERSION = "2025-12-15.clover";
/** Checkout won't take a trial that ends sooner than this. */
const MIN_TRIAL_MS = 48 * 3600_000 + 10 * 60_000;

type Obj = Record<string, unknown>;
type Price = { id: string; lookup_key?: string | null; product?: string; metadata?: Record<string, string> };
type Subscription = {
  id: string;
  status: string;
  created: number;
  cancel_at?: number | null;
  cancel_at_period_end?: boolean;
  items: { data: { id: string; current_period_end?: number; price: Price }[] };
};
type CheckoutSession = { id: string; url: string | null; created: number };

export const billingStripe = (o: { fetch?: typeof fetch } = {}): StripeClient => stripeClient({ auth: billingKey(), version: BILLING_VERSION, fetch: o.fetch, retry: { tries: 3, baseMs: 300 } });

const rpc = async <T>(db: Pick<SupabaseClient, "rpc">, fn: string, args: Obj): Promise<T> => {
  const { data, error } = await retryResult(() => db.rpc(fn, args), { tries: 3, baseMs: 200 });
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T;
};

// Products and prices --------------------------------------------------------------

const productId = (plan: PlanId, events: number) => `pulsearr_${plan}_${events}`;
const productName = (plan: PlanId, events: number) => `PulseARR ${PLAN_NAMES[plan]}, ${sizeOf(events)!.short} events a month`;

async function ensureProduct(stripe: StripeClient, p: Choice) {
  const id = productId(p.plan, p.events);
  try {
    await stripe.post("/v1/products", { id, name: productName(p.plan, p.events), statement_descriptor: "PULSEARR" }, `product_${id}`);
  } catch (e) {
    if (!(e instanceof StripeError && e.code === "resource_already_exists")) throw e;
  }
}

const readPrices = async (stripe: StripeClient, keys: string[]) => {
  const got = await stripe.get<StripeList<Price>>("/v1/prices", { active: true, lookup_keys: keys, limit: 100 });
  return new Map(got.data.map((x) => [x.lookup_key, x.id]));
};

/** The Stripe price of every plan we sell, by priceKey(), made when missing. */
async function ensurePrices(stripe: StripeClient): Promise<Map<string, string>> {
  const all = new Map<string, string>();
  // Stripe takes 10 names at a time.
  for (let i = 0; i < PICKS.length; i += 10) for (const [k, id] of await readPrices(stripe, PICKS.slice(i, i + 10).map(priceKey))) if (k) all.set(k, id);
  for (const p of PICKS) {
    const key = priceKey(p);
    if (all.has(key)) continue;
    await ensureProduct(stripe, p);
    const made = await stripe.post<Price>(
      "/v1/prices",
      { product: productId(p.plan, p.events), currency: "usd", unit_amount: cents(p), recurring: { interval: p.every }, lookup_key: key, metadata: { pulsearr: key } },
      `price_${key}`,
    );
    all.set(key, made.id);
  }
  return all;
}

/** The settings of Stripe's own pages: which plans someone can move to, and how. Made once, and again when a price changes. */
async function ensurePortal(stripe: StripeClient, prices: Map<string, string>): Promise<string> {
  const products: Record<number, Obj> = {};
  PICKS.forEach((p) => {
    const product = productId(p.plan, p.events);
    const at = Object.values(products).find((x) => x.product === product);
    if (at) (at.prices as string[]).push(prices.get(priceKey(p))!);
    else products[Object.keys(products).length] = { product, prices: [prices.get(priceKey(p))!] };
  });
  const config = {
    name: "PulseARR plans",
    business_profile: { headline: "PulseARR", privacy_policy_url: "https://pulsearr.com/privacy/", terms_of_service_url: "https://pulsearr.com/terms/" },
    default_return_url: planPage(),
    features: {
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      customer_update: { enabled: true, allowed_updates: ["email", "address", "name", "tax_id"] },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
      subscription_update: { enabled: true, default_allowed_updates: ["price"], proration_behavior: "always_invoice", trial_update_behavior: "continue_trial", products },
    },
  };
  const version = createHash("sha256").update(JSON.stringify(config)).digest("hex").slice(0, 24);
  const have = await stripe.listAll<{ id: string; metadata?: Record<string, string> }>("/v1/billing_portal/configurations", { active: true });
  const same = have.find((c) => c.metadata?.pulsearr === version);
  if (same) return same.id;
  return (await stripe.post<{ id: string }>("/v1/billing_portal/configurations", { ...config, metadata: { pulsearr: version } }, `portal_${version}`)).id;
}

let ready: { for: string; at: number; prices: Map<string, string>; portal: string } | null = null;
/** Both of the above, kept for an hour in this server process. */
async function catalog(stripe: StripeClient) {
  const key = createHash("sha256").update(`${billingKey()}:${appUrl()}`).digest("hex");
  if (ready && ready.for === key && Date.now() - ready.at < 3600_000) return ready;
  const prices = await ensurePrices(stripe);
  return (ready = { for: key, at: Date.now(), prices, portal: await ensurePortal(stripe, prices) });
}
/** Ask Stripe for the prices again (tests). */
export const forgetCatalog = () => void (ready = null);

export const planPage = () => `${appUrl()}/settings/plan`;

// What a customer has ----------------------------------------------------------------

/** Still going, or one payment away from it. Someone with one of these changes it, and never starts a second. */
const GOING = new Set(["active", "trialing", "past_due", "unpaid", "incomplete", "paused"]);
const PAID = ["active", "trialing", "past_due"];
const iso = (s: number | null | undefined) => (typeof s === "number" ? new Date(s * 1000).toISOString() : null);

/** The subscription that decides the plan: one that works, then one that's still going, then the newest. */
export function mainSubscription(list: Subscription[]): Subscription | null {
  const rank = (s: Subscription) => (PAID.includes(s.status) ? 2 : GOING.has(s.status) ? 1 : 0);
  return [...list].sort((a, b) => rank(b) - rank(a) || b.created - a.created || (a.id < b.id ? 1 : -1))[0] ?? null;
}

export type SavedSubscription = { id: string; status: string; plan: PlanId; events_limit: number; companies_limit: number; every: Choice["every"]; period_end: string | null; ends_at: string | null };

/** What we keep of a subscription, or null when it isn't for one of our plans. */
export function readSubscription(s: Subscription): SavedSubscription | null {
  const item = s.items.data[0];
  const pick = pickOfKey(item?.price.lookup_key) ?? pickOfKey(item?.price.metadata?.pulsearr);
  if (!item || !pick) return null;
  const end = iso(item.current_period_end);
  return {
    id: s.id,
    status: s.status,
    plan: pick.plan,
    events_limit: pick.events,
    companies_limit: namedIn(pick),
    every: pick.every,
    period_end: end,
    ends_at: s.cancel_at_period_end ? end : iso(s.cancel_at),
  };
}

/** Ask Stripe what this customer has now, and keep it. Null when they never paid. */
export async function syncCustomer(stripe: StripeClient, db: Pick<SupabaseClient, "rpc">, customer: string): Promise<Subscription | null> {
  // Before asking: an answer asked for later always wins, whichever is saved first.
  const asked = new Date().toISOString();
  const list = await stripe.listAll<Subscription>("/v1/subscriptions", { customer, status: "all" });
  const going = list.filter((s) => GOING.has(s.status));
  if (going.length > 1) console.error(`Billing: ${customer} has ${going.length} subscriptions going: ${going.map((s) => s.id).join(", ")}`);
  const main = mainSubscription(list);
  const row = main && readSubscription(main);
  if (main && !row) {
    console.error(`Billing: ${main.id} isn't for one of our plans, so it was left out`);
    return main;
  }
  await rpc(db, "save_subscription", { p_customer: customer, p_asked: asked, p_sub: row });
  return main;
}

// Paying ---------------------------------------------------------------------------------

export type Usage = { state: string; trial_ends_at: string | null; customer_id: string | null; asked_at: string | null; status: string | null };
export type Payer = { workspace: { id: string; name: string }; user: { id: string; email: string | null } };

async function customerFor(stripe: StripeClient, db: Pick<SupabaseClient, "rpc">, who: Payer, use: Usage): Promise<string> {
  if (use.customer_id) return use.customer_id;
  const made = await stripe.post<{ id: string }>(
    "/v1/customers",
    { name: who.workspace.name, email: who.user.email ?? undefined, metadata: { workspace_id: who.workspace.id } },
    // The words are part of the name, since Stripe refuses one name for two different requests.
    `customer_${who.workspace.id}_${createHash("sha256").update(`${who.workspace.name}\n${who.user.email}`).digest("hex").slice(0, 16)}`,
  );
  // Two people at the same moment: the first one saved is the workspace's.
  const kept = await rpc<string | null>(db, "billing_customer", { p_ws: who.workspace.id, p_customer: made.id });
  if (!kept) throw new Error("The workspace has no plan row");
  return kept;
}

const portalSession = async (stripe: StripeClient, customer: string, configuration: string, flow?: Obj) =>
  (await stripe.post<{ url: string }>("/v1/billing_portal/sessions", { customer, configuration, return_url: planPage(), flow_data: flow })).url;

/** Where to send someone who picked a plan. */
export async function choosePlan(stripe: StripeClient, db: Pick<SupabaseClient, "rpc">, who: Payer, use: Usage, pick: Choice, now = Date.now()): Promise<string> {
  const { prices, portal } = await catalog(stripe);
  const price = prices.get(priceKey(pick))!;
  const customer = await customerFor(stripe, db, who, use);
  const sub = await syncCustomer(stripe, db, customer);

  if (sub && GOING.has(sub.status)) {
    const item = sub.items.data[0];
    if (item?.price.id === price) throw new HttpError(409, "You're already on this plan.");
    // A payment to fix, or a plan set to end: Stripe's own page says so and has the button for it.
    if (!item || !["active", "trialing"].includes(sub.status) || sub.cancel_at_period_end || sub.cancel_at) return portalSession(stripe, customer, portal);
    return portalSession(stripe, customer, portal, {
      type: "subscription_update_confirm",
      subscription_update_confirm: { subscription: sub.id, items: { 0: { id: item.id, price, quantity: 1 } } },
      after_completion: { type: "redirect", redirect: { return_url: `${planPage()}?changed=1` } },
    });
  }

  const trialEnds = !sub && use.trial_ends_at ? Date.parse(use.trial_ends_at) : 0;
  await stripe.post("/v1/checkout/sessions", {
    mode: "subscription",
    customer,
    customer_update: { address: "auto", name: "auto" },
    line_items: { 0: { price, quantity: 1 } },
    // The rest of the trial stays free, and the first payment is taken when it ends.
    subscription_data: { metadata: { workspace_id: who.workspace.id }, trial_end: trialEnds - now > MIN_TRIAL_MS ? Math.floor(trialEnds / 1000) : undefined },
    success_url: `${planPage()}?changed=1`,
    cancel_url: planPage(),
  });
  // One page to pay on at a time, so nobody pays twice: the newest stays open. Two clicks at the same moment end up on
  // the same one.
  const open = await stripe.listAll<CheckoutSession>("/v1/checkout/sessions", { customer, status: "open" });
  open.sort((a, b) => b.created - a.created || (a.id < b.id ? 1 : -1));
  for (const old of open.slice(1)) {
    await stripe.post(`/v1/checkout/sessions/${old.id}/expire`).catch((e: unknown) => {
      // Paid or closed this moment. If it was paid, the plan page shows it.
      if (!(e instanceof StripeError && e.status === 400)) throw e;
    });
  }
  if (!open[0]?.url) throw new Error("Stripe gave no page to pay on");
  return open[0].url;
}

/** Stripe's page for the card, invoices and canceling. */
export async function manageUrl(stripe: StripeClient, customer: string): Promise<string> {
  return portalSession(stripe, customer, (await catalog(stripe)).portal);
}
