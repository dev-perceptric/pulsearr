// Prices and paying (src/lib/plans.ts, billing.ts, the billing routes), against a pretend Stripe that keeps what it's
// sent: one subscription per workspace whatever is clicked, the trial carried over, and Stripe's events coming twice,
// late or from someone else.
import "./helpers/serverOnly.ts";
import { json, stubFetch } from "./helpers/serverOnly.ts";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { cents, monthly, namedIn, pickOfKey, PICKS, priceKey, readPick, SIZES, yearly } from "../src/lib/plans.ts";
import { daysLeft, hasCompanies, onFree, planName, planStatus } from "../src/lib/planStatus.ts";
import { signatureHeader } from "../src/lib/stripe/webhook.ts";

Object.assign(process.env, { SUPABASE_URL: "https://db.test", SUPABASE_PUBLISHABLE_KEY: "pk", SUPABASE_SECRET_KEY: "sk", SECRETS_KEY: "x".repeat(44), APP_URL: "https://app.test", STRIPE_BILLING_SECRET_KEY: "rk_test_1", STRIPE_BILLING_WEBHOOK_SECRET: "whsec_1" });
const { BILLING_VERSION, billingStripe, choosePlan, forgetCatalog, mainSubscription, manageUrl, readSubscription, syncCustomer } = await import("../src/lib/billing.ts");
const webhook = await import("../src/app/api/billing/webhook/route.ts");

test("the prices are the ones on the pricing page", () => {
  assert.deepEqual(SIZES.map((s) => [s.events, s.analytics, s.companies, s.named]), [[10_000, 9, 29, 500], [100_000, 19, 49, 2000], [200_000, 29, 69, 4000], [500_000, 49, 99, 10_000], [1_000_000, 69, 149, 20_000]]);
  assert.deepEqual(SIZES.map((s) => [yearly(s.analytics), yearly(s.companies)]), [[7, 23], [15, 39], [23, 55], [39, 79], [55, 119]]);
  assert.equal(cents({ plan: "companies", events: 10_000, every: "year" }), 27_600);
  assert.equal(monthly({ plan: "analytics", events: 100_000, every: "month" }), 19);
  assert.deepEqual([namedIn(PICKS[0]!), namedIn({ plan: "companies", events: 200_000, every: "year" })], [0, 4000]);
});

test("a price's name says its plan back, at today's price or an old one, and nothing else gets in", () => {
  assert.equal(new Set(PICKS.map(priceKey)).size, 20);
  for (const p of PICKS) assert.deepEqual(pickOfKey(priceKey(p)), p);
  assert.deepEqual(pickOfKey("pulsearr_analytics_10000_month_500"), { plan: "analytics", events: 10_000, every: "month" });
  for (const k of ["pulsearr_analytics_5_month_900", "other", null, 7]) assert.equal(pickOfKey(k), null);
  for (const v of [null, {}, { plan: "free", events: 10_000, every: "month" }, { plan: "analytics", events: "10000", every: "month" }, { plan: "analytics", events: 10_001, every: "month" }]) assert.equal(readPick(v), null);
});

type Obj = Record<string, string>;
type Sub = { id: string; status: string; created: number; cancel_at_period_end?: boolean; cancel_at?: number | null; items: { data: { id: string; current_period_end?: number; price: { id: string; lookup_key?: string } }[] } };
const END = 1_800_000_000;

/** Stripe, as far as billing uses it. */
function pretend() {
  const prices = new Map<string, Obj>();
  const products = new Set<string>();
  const portals: { id: string; metadata: { pulsearr: string }; body: Obj }[] = [];
  const sessions: { id: string; url: string; created: number; status: string; body: Obj }[] = [];
  const seen = new Map<string, unknown>();
  const log: { method: string; path: string; body: Obj; key: string | null }[] = [];
  const st = { prices, products, portals, sessions, log, subs: [] as Sub[], customers: 0, flows: [] as Obj[], down: 0, version: "" };
  const answer = (method: string, u: URL, b: Obj): Response => {
    const p = u.pathname;
    if (p === "/v1/products") return products.has(b.id!) ? json({ error: { code: "resource_already_exists", message: "there" } }, 400) : (products.add(b.id!), json({ id: b.id }));
    if (p === "/v1/prices" && method === "GET") {
      const keys = u.searchParams.getAll("lookup_keys[]");
      assert.ok(keys.length <= 10);
      return json({ object: "list", has_more: false, data: keys.filter((k) => prices.has(k)).map((k) => ({ id: prices.get(k)!.id, lookup_key: k })) });
    }
    if (p === "/v1/prices") {
      const id = `price_${prices.size}`;
      prices.set(b.lookup_key!, { ...b, id });
      return json({ id });
    }
    if (p === "/v1/billing_portal/configurations" && method === "GET") return json({ object: "list", has_more: false, data: portals });
    if (p === "/v1/billing_portal/configurations") {
      portals.push({ id: `bpc_${portals.length}`, metadata: { pulsearr: b["metadata[pulsearr]"]! }, body: b });
      return json(portals.at(-1));
    }
    if (p === "/v1/billing_portal/sessions") return (st.flows.push(b), json({ url: b["flow_data[type]"] ? "https://stripe.test/confirm" : "https://stripe.test/portal" }));
    if (p === "/v1/customers") return json({ id: `cus_${++st.customers}` });
    if (p === "/v1/subscriptions") return json({ object: "list", has_more: false, data: st.subs });
    if (p === "/v1/checkout/sessions" && method === "GET") return json({ object: "list", has_more: false, data: sessions.filter((s) => s.status === "open") });
    if (p === "/v1/checkout/sessions") {
      const id = `cs_${String(sessions.length).padStart(3, "0")}`;
      sessions.push({ id, url: `https://stripe.test/pay/${id}`, created: 100 + Math.floor(sessions.length / 2), status: "open", body: b });
      return json(sessions.at(-1));
    }
    const ex = /^\/v1\/checkout\/sessions\/(\w+)\/expire$/.exec(p);
    if (ex) {
      const s = sessions.find((x) => x.id === ex[1])!;
      if (s.status !== "open") return json({ error: { message: "not open" } }, 400);
      s.status = "expired";
      return json(s);
    }
    throw new Error(`Stripe doesn't know ${method} ${p}`);
  };
  const fetch = (async (input: unknown, init: RequestInit = {}) => {
    const u = new URL(String(input));
    const method = init.method ?? "GET";
    const h = new Headers(init.headers);
    st.version = h.get("stripe-version") ?? "";
    const b = Object.fromEntries(new URLSearchParams(String(init.body ?? "")));
    const key = h.get("idempotency-key");
    log.push({ method, path: u.pathname, body: b, key });
    if (st.down-- > 0) return json({}, 503);
    if (key && seen.has(key)) return json(seen.get(key));
    const res = answer(method, u, b);
    if (key && res.ok) seen.set(key, await res.clone().json());
    return res;
  }) as typeof globalThis.fetch;
  return Object.assign(st, { fetch });
}

/** The database's part: one customer, and the newest answer about its subscription. */
function database() {
  const d = { customer: null as string | null, saved: [] as { p_sub: Obj | null; p_asked: string }[], rpc: null as never };
  d.rpc = (async (fn: string, a: Record<string, unknown>) => {
    if (fn === "billing_customer") return { data: (d.customer ??= a.p_customer as string), error: null };
    if (fn === "save_subscription") return (d.saved.push(a as never), { data: true, error: null });
    return { data: null, error: { message: `no ${fn}` } };
  }) as never;
  return d;
}
const WS = "b0000000-0000-4000-8000-000000000001";
const who = { workspace: { id: WS, name: "Acme" }, user: { id: "u1", email: "a@acme.com" } };
const NOW = Date.parse("2026-12-01T00:00:00Z");
const use = (o: object = {}) => ({ state: "trial", trial_ends_at: "2026-12-11T00:00:00Z", customer_id: null, asked_at: null, status: null, ...o });
const pick = { plan: "companies", events: 100_000, every: "month" } as const;
const subOf = (s: ReturnType<typeof pretend>, o: Partial<Sub> = {}, key = priceKey(pick)): Sub => ({ id: "sub_1", status: "active", created: 1, cancel_at_period_end: false, items: { data: [{ id: "si_1", current_period_end: END, price: { id: s.prices.get(key)?.id ?? "price_old", lookup_key: key } }] }, ...o });
beforeEach(() => forgetCatalog());

test("the first payment: products and prices are made once, and the trial's days stay free", async () => {
  const s = pretend();
  const db = database();
  const stripe = billingStripe({ fetch: s.fetch });
  assert.equal(await choosePlan(stripe, db, who, use(), pick, NOW), "https://stripe.test/pay/cs_000");
  assert.deepEqual([s.products.size, s.prices.size, s.portals.length, s.version], [10, 20, 1, BILLING_VERSION]);
  const price = s.prices.get("pulsearr_companies_100000_month_4900")!;
  assert.deepEqual([price.unit_amount, price.currency, price["recurring[interval]"]], ["4900", "usd", "month"]);
  assert.equal(s.prices.get("pulsearr_analytics_10000_year_8400")!.unit_amount, "8400");
  const b = s.sessions[0]!.body;
  assert.deepEqual([b.mode, b["line_items[0][price]"], b.customer, b["subscription_data[trial_end]"]], ["subscription", price.id, "cus_1", String(Date.parse("2026-12-11T00:00:00Z") / 1000)]);
  const portal = s.portals[0]!.body;
  assert.equal(Object.keys(portal).filter((k) => k.endsWith("[product]")).length, 10);
  assert.equal(portal["features[subscription_update][trial_update_behavior]"], "continue_trial");
  forgetCatalog();
  await manageUrl(stripe, "cus_1");
  assert.deepEqual([s.products.size, s.prices.size, s.portals.length], [10, 20, 1], "another server finds them");
});

test("a trial with under two days left, over, used up or never given isn't given at checkout", async () => {
  const s = pretend();
  const stripe = billingStripe({ fetch: s.fetch });
  for (const t of ["2026-12-02T12:00:00Z", "2026-11-01T00:00:00Z", null]) await choosePlan(stripe, database(), who, use({ trial_ends_at: t }), pick, NOW);
  s.subs = [subOf(s, { status: "canceled" })];
  await choosePlan(stripe, database(), who, use(), pick, NOW);
  assert.deepEqual(s.sessions.map((x) => x.body["subscription_data[trial_end]"]), [undefined, undefined, undefined, undefined]);
});

test("clicking twice, or two people at once, leaves one page to pay on and one customer", async () => {
  const s = pretend();
  const db = database();
  const stripe = billingStripe({ fetch: s.fetch });
  const urls = await Promise.all([1, 2, 3, 4].map((i) => choosePlan(stripe, db, { ...who, user: { id: `u${i}`, email: `${i}@acme.com` } }, use(), pick, NOW)));
  const open = s.sessions.filter((x) => x.status === "open");
  assert.equal(open.length, 1);
  assert.equal(urls.at(-1), open[0]!.url);
  assert.equal(new Set(s.sessions.map((x) => x.body.customer)).size, 1);
});

test("someone who already pays changes their plan on Stripe's page, and never gets a second subscription", async () => {
  const s = pretend();
  const db = database();
  const stripe = billingStripe({ fetch: s.fetch });
  await manageUrl(stripe, "cus_1");
  const paying = use({ customer_id: "cus_1" });
  s.subs = [subOf(s)];
  await assert.rejects(choosePlan(stripe, db, who, paying, pick, NOW), /already on this plan/);
  const bigger = { ...pick, events: 500_000 };
  assert.equal(await choosePlan(stripe, db, who, paying, bigger, NOW), "https://stripe.test/confirm");
  const f = s.flows.at(-1)!;
  assert.deepEqual([f["flow_data[subscription_update_confirm][subscription]"], f["flow_data[subscription_update_confirm][items][0][id]"], f["flow_data[subscription_update_confirm][items][0][price]"]], ["sub_1", "si_1", s.prices.get(priceKey(bigger))!.id]);
  for (const o of [{ status: "past_due" }, { status: "unpaid" }, { cancel_at_period_end: true }]) {
    s.subs = [subOf(s, o)];
    assert.equal(await choosePlan(stripe, db, who, paying, bigger, NOW), "https://stripe.test/portal", JSON.stringify(o));
  }
  assert.equal(s.sessions.length, 0);
});

test("what's kept of a subscription, and which one counts when there are several", () => {
  const s = pretend();
  assert.deepEqual(readSubscription(subOf(s)), { id: "sub_1", status: "active", plan: "companies", events_limit: 100_000, companies_limit: 2000, every: "month", period_end: new Date(END * 1000).toISOString(), ends_at: null });
  assert.equal(readSubscription(subOf(s, { cancel_at_period_end: true }))!.ends_at, new Date(END * 1000).toISOString());
  assert.equal(readSubscription(subOf(s, {}, "someone_elses_price")), null);
  const list = [subOf(s, { id: "a", status: "canceled", created: 9 }), subOf(s, { id: "b", created: 1 }), subOf(s, { id: "c", status: "unpaid", created: 5 })];
  assert.deepEqual([mainSubscription(list)!.id, mainSubscription(list.toReversed())!.id, mainSubscription([])], ["b", "b", null]);
});

test("a busy Stripe is asked again, and a sync says when it asked", async () => {
  const s = pretend();
  const db = database();
  s.subs = [subOf(s)];
  s.down = 2;
  const before = new Date().toISOString();
  await syncCustomer(billingStripe({ fetch: s.fetch }), db, "cus_1");
  assert.equal(db.saved[0]!.p_sub!.plan, "companies");
  assert.ok(db.saved[0]!.p_asked >= before && db.saved[0]!.p_asked <= new Date().toISOString());
  s.subs = [];
  await syncCustomer(billingStripe({ fetch: s.fetch }), db, "cus_1");
  assert.equal(db.saved[1]!.p_sub, null);
});

test("the webhook: signed events about our customers ask Stripe fresh; the rest change nothing", async () => {
  const s = pretend();
  s.subs = [subOf(s)];
  const saves: string[] = [];
  let known = true;
  let dbDown = false;
  const f = stubFetch((u, init) => {
    if (u.host === "api.stripe.com") return s.fetch(u.href, init);
    if (dbDown) return json({ message: "gone" }, 400);
    if (u.pathname.endsWith("/workspace_plans")) return json(known ? [{ workspace_id: WS }] : []);
    if (u.pathname.endsWith("/save_subscription")) return (saves.push(String(init.body)), json(true));
    return json({}, 404);
  });
  const event = (o: object = {}) => JSON.stringify({ id: "evt_1", object: "event", type: "customer.subscription.updated", created: 1, livemode: true, data: { object: { object: "subscription", id: "sub_1", customer: "cus_1", status: "canceled" } }, ...o });
  const send = (body: string, sig = signatureHeader(body, "whsec_1")) => webhook.POST(new Request("https://app.test/api/billing/webhook", { method: "POST", headers: { "stripe-signature": sig }, body }));
  try {
    assert.equal((await send(event(), "t=1,v1=bad")).status, 400);
    assert.equal((await send("{}")).status, 400);
    assert.equal(saves.length, 0);
    assert.deepEqual([(await send(event())).status, (await send(event())).status], [200, 200]);
    assert.equal(JSON.parse(saves[1]!).p_sub.status, "active", "Stripe's answer now, whatever the event said");
    assert.equal((await send(event({ type: "customer.updated" }))).status, 200);
    assert.equal((await send(event({ account: "acct_x" }))).status, 200);
    known = false;
    assert.equal((await send(event())).status, 200);
    assert.equal(saves.length, 2);
    known = true;
    dbDown = true;
    const quiet = console.error;
    console.error = () => {};
    assert.equal((await send(event())).status, 500, "Stripe sends it again");
    console.error = quiet;
    delete process.env.STRIPE_BILLING_WEBHOOK_SECRET;
    assert.equal((await send(event())).status, 503);
  } finally {
    process.env.STRIPE_BILLING_WEBHOOK_SECRET = "whsec_1";
    f.restore();
  }
});

test("the status the screens read: billing off means everything's open, whatever the row says", () => {
  const row = { state: "ended", names: false, trial_ends_at: "2026-12-11T00:00:00Z", companies_limit: 500, events: "12", companies: 3, companies_on: true };
  const off = planStatus(row, { billing: false, companies: true });
  assert.deepEqual([off.state, off.names, off.eventsLimit, hasCompanies(off)], ["open", true, null, true]);
  const ended = planStatus(row, { billing: true, companies: true });
  assert.deepEqual([ended.state, hasCompanies(ended), ended.events], ["ended", false, 12]);
  assert.equal(hasCompanies(planStatus(row, { billing: false, companies: false })), false);
  const free = planStatus({ state: "free", names: false, free_events: 2500, free_used: "1200", trial_ends_at: null }, { billing: true, companies: true });
  assert.deepEqual([free.state, planName(free), free.freeEvents, free.freeUsed, free.eventsLimit, hasCompanies(free)], ["free", "Free", 2500, 1200, null, false]);
  assert.deepEqual([onFree(free), onFree({ ...free, state: "ended" }), onFree(ended), onFree({ ...free, state: "ended", status: "canceled" })], [true, true, false, false]);
  assert.deepEqual([daysLeft("2026-12-11T00:00:00Z", NOW), daysLeft("2026-12-01T01:00:00Z", NOW), daysLeft("2026-11-01T00:00:00Z", NOW)], [10, 1, 0]);
});
