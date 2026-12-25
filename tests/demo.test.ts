// The public demo without a database (tests/db/demo.test.ts has the rest): the story, what may be asked, and the API.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { json, stubFetch } from "./helpers/serverOnly.ts";
import { DEMO, DEMO_READS, demoRead } from "../src/lib/demo.ts";
import { buildCustomer, fromStripe } from "../src/lib/mrr/index.ts";
import { demoStory, VISIT_DAYS } from "../worker/demo/story.ts";

const { answerDemo, forgetDemo } = await import("../src/lib/demoReads.ts");
process.env.SUPABASE_URL = "https://db.example.com";
process.env.SUPABASE_SECRET_KEY = "sb_secret_x";
process.env.SECRETS_KEY = "k";

const SQL = readFileSync(join(import.meta.dirname, "..", "supabase", "migrations", "032_demo_channel_quality.sql"), "utf8").replace(/--[^\n]*/g, "");

test("the database function reads the same workspace, as the same member, and knows the same questions", () => {
  assert.deepEqual([...new Set(SQL.match(/[0-9a-f]{8}-[0-9a-f-]{27}/g))].sort(), [DEMO.user, DEMO.workspace].sort());
  assert.deepEqual([...SQL.matchAll(/^ {4}when '(\w+)' then$/gm)].map((m) => m[1]).sort(), Object.keys(DEMO_READS).sort());
  assert.doesNotMatch(SQL, /\bexecute\s+(?!on\b)|format\s*\(/i, "nothing is built from text");
  assert.doesNotMatch(SQL, /p_ws/, "the caller's workspace is never read");
});

test("a question is asked only when its name and every argument are right", () => {
  const good = { p_from: "2026-12-01", p_to: "2026-12-22" };
  assert.deepEqual(demoRead("metric_summary", { ...good, p_ws: "anything" }), { fn: "metric_summary", args: good });
  assert.deepEqual(demoRead("sources", null), { fn: "sources", args: {} });
  // The same question in another order is the same question.
  assert.equal(JSON.stringify(demoRead("overview", { p_to: "2026-12-22", p_filters: { country: "DE" }, p_from: "2026-12-01" })), JSON.stringify(demoRead("overview", { ...good, p_filters: { country: "DE" }, p_site: null })));
  for (const [fn, args] of [
    ["set_goal", { p_amount: 1 }], ["delete_visitor", {}], ["boot", {}], ["constructor", {}], ["__proto__", {}], ["toString", null],
    ["overview", { ...good, p_from: "2026-13-01" }], ["overview", { ...good, p_from: "infinity" }], ["overview", { ...good, p_filters: [] }], ["overview", { ...good, p_filters: { country: "x".repeat(3000) } }],
    ["overview", { ...good, p_other: 1 }], ["overview", []], ["overview", "x"], ["moment", { p_id: "1' or 1=1" }], ["feed", { p_limit: 100000 }], ["feed", { p_limit: "50" }], ["feed", { p_before: "yesterday" }], ["visitor_list", { p_search: "x".repeat(201) }],
  ] as [string, unknown][]) assert.equal(demoRead(fn, args), null, `${fn} ${JSON.stringify(args)?.slice(0, 60)}`);
  assert.ok(demoRead("feed", { p_before: "2026-12-22T10:00:00.123456+00:00" }), "a moment as the database writes it");
});

const MOMENTS = ["2026-12-22T00:00:30Z", "2026-12-22T11:59:00Z", "2027-02-28T23:59:59Z", "2028-02-29T06:00:00Z", "2027-05-31T18:00:00Z"];

test("the story holds together at any moment", () => {
  for (const m of MOMENTS) {
    const s = demoStory(new Date(m));
    const now = Date.parse(m) / 1000;
    const visitors = new Map(s.visitors.map((v) => [v.id, v]));
    const uniq = (ids: unknown[], what: string) => assert.equal(new Set(ids).size, ids.length, `${what} ${m}`);
    uniq(s.visitors.map((v) => v.id), "visitors");
    uniq(s.visitors.map((v) => v.vid), "browsers");
    uniq(s.people.map((p) => p.email), "emails");
    uniq(s.events.map((e) => e.eid), "events");
    uniq(s.days.map((d) => `${d.visitor_id}:${d.day}`), "days");
    for (const list of [s.customers, s.subscriptions, s.invoices, s.charges, s.refunds, s.invoices.flatMap((i) => (i.lines as { data: { id: string }[] }).data)]) uniq(list.map((x) => x.id), "Stripe objects");
    assert.ok(s.events.every((e) => e.at <= now && visitors.has(e.visitor_id)), "nothing is later than now");
    assert.ok([...s.customers, ...s.subscriptions, ...s.invoices, ...s.charges, ...s.refunds, ...s.stripeEvents].every((x) => (x.created as number) <= now));
    // What each visitor's row says is what their events add up to.
    const tally = new Map<string, { pages: number; sids: Set<string>; first: number; last: number }>();
    for (const e of s.events) {
      const t = tally.get(e.visitor_id) ?? { pages: 0, sids: new Set(), first: e.at, last: e.at };
      t.sids.add(e.sid);
      t.pages += e.kind === "pageview" ? 1 : 0;
      [t.first, t.last] = [Math.min(t.first, e.at), Math.max(t.last, e.at)];
      tally.set(e.visitor_id, t);
    }
    for (const v of s.visitors) {
      const t = tally.get(v.id)!;
      assert.deepEqual([v.pageviews, v.sessions, v.first_seen, v.last_seen], [t.pages, t.sids.size, t.first, t.last], `${v.id} ${m}`);
    }
    // Every paying customer was seen on the website before they paid, once the website has visits at all.
    const vids = new Map(s.visitors.map((v) => [v.vid, v]));
    const from = Math.floor(now / 86_400 - (VISIT_DAYS - 1)) * 86_400;
    for (const c of s.customers) {
      const vid = (c.metadata as Record<string, string>).pulsearr_visitor_id;
      assert.equal(!!vid, (c.created as number) + 5 >= from, `${String(c.id)} ${m}`);
      if (vid) assert.ok(vids.get(vid)!.first_seen < (c.created as number) && vids.get(vid)!.person_id, `${String(c.id)} ${m}`);
    }
    assert.ok(s.people.every((p) => p.email.endsWith(".example")) && s.customers.every((c) => String(c.email).endsWith(".example")));
  }
});

test("the same moment gives the same story, and tomorrow keeps yesterday's visitors", () => {
  const at = new Date("2026-12-22T18:00:00Z");
  assert.deepEqual(demoStory(at), demoStory(at));
  const ids = (m: string, day: string) => new Set(demoStory(new Date(m)).days.filter((d) => d.day === day).map((d) => d.visitor_id));
  const [today, later] = [ids("2026-12-22T23:59:00Z", "2026-12-21"), ids("2026-12-23T23:59:00Z", "2026-12-21")];
  assert.ok([...today].filter((x) => later.has(x)).length / today.size > 0.85);
});

test("upgrades, downgrades and cancellations come from the Stripe objects behind them", () => {
  const now = "2026-12-22T18:00:00Z";
  const s = demoStory(new Date(now));
  const of = (list: Record<string, unknown>[], id: unknown) => list.filter((x) => x.customer === id);
  const causes = new Map<string, Set<string>>();
  let mrr = 0;
  for (const c of s.customers) {
    const events = s.stripeEvents.filter((e) => e.customer_id === c.id).map((e) => ({ id: e.id, type: e.type, created: e.created, data: { object: { id: e.object_id }, previous_attributes: Object.fromEntries(e.changed.map((k) => [k, null])) } }));
    const r = buildCustomer(fromStripe({ customer: c, subscriptions: of(s.subscriptions, c.id), invoices: of(s.invoices, c.id), prices: s.prices, events }, { currency: "usd", asOf: now.slice(0, 10) }));
    for (const m of r.movements) causes.set(m.kind, (causes.get(m.kind) ?? new Set()).add(m.cause.type));
    mrr += r.mrr;
    // What the engine says they pay now is their plan's price, or nothing once they've left.
    const live = of(s.subscriptions, c.id).filter((x) => x.status === "active").reduce((a, x) => a + Number((x.items as { data: { price: { unit_amount: number } }[] }).data[0]!.price.unit_amount), 0);
    assert.equal(r.mrr, live, String(c.id));
  }
  assert.ok(mrr > 1_500_000 && mrr < 3_500_000, `${mrr}`);
  assert.deepEqual([...causes.keys()].sort(), ["churn", "contraction", "expansion", "new", "reactivation"]);
  assert.ok(causes.get("contraction")!.has("event") && causes.get("expansion")!.has("invoice") && causes.get("churn")!.has("subscription"));
});

// ---------- the API ----------

afterEach(() => forgetDemo());
const post = (fn: string, body: unknown, ip = "203.0.113.7") => answerDemo(new Request(`https://app.example.com/api/demo/rest/v1/rpc/${fn}`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { "x-forwarded-for": ip } }), ["rpc", fn]);
const get = (path: string, accept = "application/json") => answerDemo(new Request(`https://app.example.com/api/demo/rest/v1/${path}`, { headers: { accept } }), path.split("?")[0]!.split("/"));
const RANGE = { p_from: "2026-12-01", p_to: "2026-12-22" };
const reads = (calls: { url: URL }[]) => calls.filter((c) => c.url.pathname.endsWith("/rpc/demo_read")).length;

test("the same question is asked of the database once, however many ask it", async () => {
  const stub = stubFetch((url) => (url.pathname.endsWith("/take_rate") ? json(true) : json([{ metric: "mrr", value: 5 }])));
  try {
    const all = await Promise.all(Array.from({ length: 20 }, (_, i) => post("metric_summary", { ...RANGE, p_ws: `w${i}` }, `203.0.113.${i}`)));
    for (const r of all) assert.deepEqual([r.status, await r.json()], [200, [{ metric: "mrr", value: 5 }]]);
    assert.equal((await post("metric_summary", RANGE)).status, 200);
    assert.equal(reads(stub.calls), 1);
    const sent = JSON.parse(stub.calls.find((c) => c.url.pathname.endsWith("/demo_read"))!.body);
    assert.deepEqual(sent, { p_fn: "metric_summary", p_args: RANGE }, "no workspace is passed on");
    await post("metric_summary", { ...RANGE, p_to: "2026-12-21" });
    assert.equal(reads(stub.calls), 2);
  } finally {
    stub.restore();
  }
});

test("what isn't in the demo never reaches the database", async () => {
  const stub = stubFetch(() => json(true));
  try {
    const answers = [
      await post("set_goal", { p_amount: 1 }), await post("sources", {}), await post("overview", "{nope"), await post("overview", { ...RANGE, p_filters: { a: "x".repeat(5000) } }), await get("stripe_customers?select=*"), await get("rpc/overview"), await get("sources/x"),
      await answerDemo(new Request("https://app.example.com/api/demo/rest/v1/sources", { method: "POST", body: "{}" }), ["sources"]),
    ];
    for (const r of answers) {
      assert.ok(r.status >= 400 && r.status < 500, `${r.status}`);
      assert.deepEqual(await r.json(), { message: "Not in the demo." });
    }
    assert.equal(stub.calls.length, 0);
  } finally {
    stub.restore();
  }
});

test("one row on its own, a busy answer, and a failure that isn't kept", async () => {
  let mode: "ok" | "busy" | "soon" | "down" = "ok";
  const stub = stubFetch((url) => {
    if (url.pathname.endsWith("/take_rate")) return json(mode !== "busy");
    return mode === "soon" ? json({ code: "P0002", message: "The demo isn't ready yet" }, 400) : mode === "down" ? json({ code: "42P01", message: "relation secret_table does not exist" }, 404) : json([{ currency: "usd" }]);
  });
  const quiet = console.error;
  console.error = () => {};
  try {
    mode = "down";
    const down = await get("workspaces");
    assert.deepEqual([down.status, await down.json()], [500, { message: "Couldn't load the demo. Try again." }]);
    mode = "soon";
    assert.equal((await get("workspaces")).status, 503);
    mode = "busy";
    const busy = await get("workspaces");
    assert.deepEqual([busy.status, await busy.json()], [429, { message: "The demo is busy. Try again in a few minutes." }]);
    mode = "ok";
    assert.deepEqual(await (await get("workspaces?select=currency", "application/vnd.pgrst.object+json")).json(), { currency: "usd" });
    assert.deepEqual(await (await get("workspaces")).json(), [{ currency: "usd" }]);
    mode = "busy";
    assert.equal((await get("workspaces")).status, 200, "an answer already here costs nothing");
  } finally {
    console.error = quiet;
    stub.restore();
  }
});
