// Plans, monthly use and companies against a real database (016_plans.sql): events counted exactly when they come at
// once, twice or in the wrong month; limits told once; Stripe's answers in any order; and a company named only when it
// may be.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import pg from "pg";
import { readEvent } from "../../src/lib/visits.ts";
import { makeHandlers } from "../../worker/handlers.ts";
import { EmailError, type Email } from "../../src/lib/email.ts";
import type { Job } from "../../src/lib/jobs.ts";

const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 12 });
after(() => pool.end());
type Obj = Record<string, unknown>;
const q = async <R = Obj>(text: string, params: unknown[] = []) => (await pool.query(text, params)).rows as R[];
const val = async <T>(text: string, params: unknown[] = []) => Object.values((await q(text, params))[0] ?? {})[0] as T;
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36";
let n = 0;

async function setup() {
  const ws = randomUUID();
  const user = randomUUID();
  const mate = randomUUID();
  const domain = `team${++n}.com`;
  for (const [id, role] of [[user, "owner"], [mate, "member"]] as const) {
    await q("insert into auth.users (id, email) values ($1, $2)", [id, `${id.slice(0, 8)}@${domain}`]);
    if (role === "owner") await q("insert into workspaces (id, name) values ($1, 'W')", [ws]);
    await q("insert into workspace_members (workspace_id, user_id, role, email) values ($1, $2, $3, $4)", [ws, id, role, `${id.slice(0, 8)}@${domain}`]);
  }
  const key = await val<string>("insert into sites (workspace_id, domain) values ($1, $2) returning key", [ws, domain]);
  const send = async (o: Obj, country = "US") => {
    const e = readEvent({ site: key, kind: "pageview", sid: o.vid, eid: randomUUID(), url: `https://${domain}/`, ...o }, `https://${domain}`, UA, { country, hosting: o.hosting === true })!;
    return val<string>("select collect($1, $2, $3, $4::jsonb)", [key, domain, `ip${n}`, JSON.stringify(e.event)]);
  };
  const as = async <R = Obj>(sql: string, params: unknown[] = [], who = user): Promise<R[]> => {
    const c = await pool.connect();
    try {
      await c.query("begin");
      await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: who, role: "authenticated" })]);
      await c.query("set local role authenticated");
      const { rows } = await c.query(sql, params);
      await c.query("commit");
      return rows as R[];
    } catch (e) {
      await c.query("rollback");
      throw e;
    } finally {
      c.release();
    }
  };
  /** A team that was here before billing, or one that has had every event the free plan gives. */
  const old = () => q("update workspaces set created_at = now() - interval '3 days' where id = $1", [ws]);
  const usedUp = () => q("update workspace_plans set free_from = -2500 where workspace_id = $1", [ws]);
  const usage = () => val<Obj>("select plan_usage($1)", [ws]);
  const take = (vid: string, net: string) => val<string>("select take_company($1, $2, $3)", [key, vid, net]);
  const answer = (net: string, dom: string | null) => q("select answer_company($1, $2)", [net, dom]);
  /** A visitor from a company, named the way the server does it. */
  const visit = async (dom: string, net = randomUUID(), vid: string = randomUUID()) => {
    await send({ vid });
    let r = await take(vid, net);
    if (r === "ask") {
      await answer(net, dom);
      r = await take(vid, net);
    }
    return { vid, net, r };
  };
  const on = (europe = false) => as("select set_companies($1, true, $2)", [ws, europe]);
  return { ws, user, mate, domain, key, send, as, usage, take, answer, visit, on, old, usedUp };
}
type Team = Awaited<ReturnType<typeof setup>>;

const sub = (o: Obj = {}) => ({ id: "sub_1", status: "active", plan: "companies", events_limit: 100_000, companies_limit: 2000, every: "month", period_end: "2026-12-31T00:00:00Z", ends_at: null, ...o });
async function pay(t: Team, o: Obj = {}, asked = new Date().toISOString()) {
  await q("select start_plan($1, 2500, 14, 500)", [t.ws]);
  const customer = await val<string>("select billing_customer($1, $2)", [t.ws, `cus_${t.ws}`]);
  return val<boolean>("select save_subscription($1, $2, $3::jsonb)", [customer, asked, JSON.stringify(sub(o))]);
}

test("events are counted exactly: at once, sent twice, goals and sign-ins too", async () => {
  const t = await setup();
  const vid = randomUUID();
  const eid = randomUUID();
  await Promise.all([...Array.from({ length: 40 }, () => t.send({ vid: randomUUID() })), ...Array.from({ length: 10 }, () => t.send({ vid, eid }))]);
  assert.equal((await t.usage()).events, 41, "40 visitors and one event sent ten times");
  await t.send({ vid, kind: "goal", name: "signup" });
  await t.send({ vid, kind: "identify", user_id: "u1" });
  await t.send({ vid, kind: "identify", user_id: "u1" });
  assert.equal((await t.usage()).events, 43, "a sign-in seen again isn't another event");
  await t.send({ vid: randomUUID(), hosting: true });
  assert.equal((await t.usage()).events, 43, "a bot isn't counted");
  assert.equal((await t.usage()).events, await val<number>("select count(*)::int from site_events where workspace_id = $1", [t.ws]));
});

test("each month starts at zero", async () => {
  const t = await setup();
  await q("insert into usage_months (workspace_id, month, events) values ($1, (this_month() - interval '1 month')::date, 9000)", [t.ws]);
  assert.equal((await t.usage()).events, 0);
  await t.send({ vid: randomUUID() });
  assert.equal((await t.usage()).events, 1);
});

test("a team from before billing has everything for 14 days, once, and ends without a plan", async () => {
  const t = await setup();
  assert.deepEqual([(await t.usage()).state, (await t.usage()).names], ["open", true]);
  await t.old();
  await Promise.all(Array.from({ length: 5 }, () => q("select start_plan($1, 2500, 14, 500)", [t.ws])));
  const first = await t.usage();
  assert.deepEqual([first.state, first.names, first.companies_limit], ["trial", true, 500]);
  await q("select start_plan($1, 9000, 90, 500)", [t.ws]);
  assert.equal((await t.usage()).trial_ends_at, first.trial_ends_at, "asking again never makes it longer");
  await t.usedUp();
  await q("update workspace_plans set trial_ends_at = now() - interval '1 second' where workspace_id = $1", [t.ws]);
  assert.deepEqual([(await t.usage()).state, (await t.usage()).names], ["ended", false]);
  assert.equal(await t.send({ vid: randomUUID() }), "ok", "visits are still counted");
  await pay(t, { plan: "analytics", companies_limit: 0 });
  assert.deepEqual([(await t.usage()).state, (await t.usage()).names], ["paid", false]);
});

test("a new workspace starts on the free plan: 2,500 events in all, whatever the month, then it needs a plan", async () => {
  const t = await setup();
  await Promise.all(Array.from({ length: 5 }, () => q("select start_plan($1, 2500, 14, 500)", [t.ws])));
  const first = await t.usage();
  assert.deepEqual([first.state, first.names, first.trial_ends_at, first.free_events, first.free_used], ["free", false, null, 2500, 0]);
  await q("insert into usage_months (workspace_id, month, events) values ($1, (this_month() - interval '1 month')::date, 1500), ($1, this_month(), 997)", [t.ws]);
  await t.send({ vid: randomUUID() });
  const eid = randomUUID();
  const vid = randomUUID();
  await Promise.all(Array.from({ length: 5 }, () => t.send({ vid, eid })));
  assert.deepEqual([(await t.usage()).free_used, (await t.usage()).state], [2499, "free"], "one event sent five times is one");
  await Promise.all([t.send({ vid: randomUUID() }), t.send({ vid: randomUUID() })]);
  assert.deepEqual([(await t.usage()).free_used, (await t.usage()).state], [2501, "ended"], "both kept, and the screens ask for a plan");
  assert.equal(await t.send({ vid: randomUUID() }), "ok", "visits are still counted");
  await t.as("select delete_site(id) from sites where workspace_id = $1", [t.ws]);
  assert.equal((await t.usage()).state, "ended", "deleting the website gives none back");
  await q("select start_plan($1, 9000, 90, 500)", [t.ws]);
  assert.equal((await t.usage()).state, "ended", "opening it again doesn't either");
  await pay(t);
  assert.equal((await t.usage()).state, "paid");
});

test("the beta's own events never use up the free ones", async () => {
  const t = await setup();
  await t.old();
  await q("insert into usage_months (workspace_id, month, events) values ($1, (this_month() - interval '1 month')::date, 90000), ($1, this_month(), 5000)", [t.ws]);
  await q("select start_plan($1, 2500, 14, 500)", [t.ws]);
  await t.send({ vid: randomUUID() });
  assert.deepEqual([(await t.usage()).state, (await t.usage()).free_used], ["trial", 1]);
  await q("update workspace_plans set trial_ends_at = now() - interval '1 second' where workspace_id = $1", [t.ws]);
  assert.equal((await t.usage()).state, "free", "what's left of the free plan comes after the 14 days");
});

test("the free plan has one website, even when two are added at once, and a paid one has more", async () => {
  const t = await setup();
  await t.as("select delete_site(id) from sites where workspace_id = $1", [t.ws]);
  await q("select start_plan($1, 2500, 14, 500)", [t.ws]);
  const add = (d: string) => t.as("select create_site($1, $2)", [t.ws, d]);
  const got = await Promise.allSettled(["a", "b", "c"].map((x) => add(`${x}.${t.domain}`)));
  assert.equal(got.filter((r) => r.status === "fulfilled").length, 1);
  for (const r of got) if (r.status === "rejected") assert.match(String(r.reason), /free plan covers one website/);
  await pay(t);
  await add(`d.${t.domain}`);
  assert.equal(await val("select count(*)::int from sites where workspace_id = $1", [t.ws]), 2);
});

test("the free events are told near the end and at the end, once each", async () => {
  const t = await setup();
  await q("select start_plan($1, 2500, 14, 500)", [t.ws]);
  const due = () => q("select due_plan_emails()").then(() => q<{ key: string }>("select key from jobs where workspace_id = $1 and kind = 'plan.email' order by key", [t.ws])).then((r) => r.map((j) => j.key));
  const used = (n: number) => q("insert into usage_months (workspace_id, month, events) values ($1, this_month(), $2) on conflict (workspace_id, month) do update set events = $2", [t.ws, n]);
  await used(1999);
  assert.deepEqual(await due(), []);
  await used(2000);
  await Promise.all([due(), due(), due()]);
  assert.deepEqual(await due(), ["free-soon"]);
  await used(2500);
  await Promise.all([due(), due(), due()]);
  assert.deepEqual(await due(), ["free-soon", "free-used"]);
  // A quiet week that jumps past both says only the last, and someone whose plan was canceled isn't told about free events.
  const fast = await setup();
  await q("select start_plan($1, 2500, 14, 500)", [fast.ws]);
  await fast.usedUp();
  const gone = await setup();
  await pay(gone, { status: "canceled" });
  await gone.usedUp();
  await due();
  const keys = (ws: string) => q<{ key: string }>("select key from jobs where workspace_id = $1 and kind = 'plan.email'", [ws]).then((r) => r.map((j) => j.key));
  assert.deepEqual([await keys(fast.ws), await keys(gone.ws)], [["free-used"], []]);
});

test("Stripe's answers in the wrong order, or twice, leave the newest one", async () => {
  const t = await setup();
  await pay(t, {}, "2026-12-01T10:00:00Z");
  await pay(t, { events_limit: 500_000 }, "2026-12-01T10:00:05Z");
  await pay(t, { events_limit: 10_000 }, "2026-12-01T10:00:02Z");
  assert.equal((await t.usage()).events_limit, 500_000);
  await pay(t, { events_limit: 500_000, status: "canceled" }, "2026-12-02T10:00:00Z");
  await pay(t, { events_limit: 500_000, status: "active" }, "2026-12-01T10:00:06Z");
  assert.equal((await t.usage()).state, "free", "canceled, with free events left");
  assert.equal(await val("select save_subscription('cus_nobody', now(), $1::jsonb)", [JSON.stringify(sub())]), false);
});

test("two people starting to pay at once share one customer", async () => {
  const t = await setup();
  await q("select start_plan($1, 2500, 14, 500)", [t.ws]);
  const got = await Promise.all(["a", "b", "c"].map((x) => val<string>("select billing_customer($1, $2)", [t.ws, `cus_${x}_${t.ws}`])));
  assert.equal(new Set(got).size, 1);
});

test("each limit is told once, and again only for a bigger plan", async () => {
  const t = await setup();
  await pay(t, { events_limit: 10_000, companies_limit: 2 });
  await q("insert into usage_months (workspace_id, month, events, companies) values ($1, this_month(), 10000, 1)", [t.ws]);
  const due = () => q("select due_plan_emails()").then(() => q<{ key: string }>("select key from jobs where workspace_id = $1 and kind = 'plan.email' order by created_at, key", [t.ws]));
  assert.deepEqual(await due(), [], "exactly at the limit isn't over it");
  await q("update usage_months set events = 10001, companies = 2 where workspace_id = $1", [t.ws]);
  await Promise.all([due(), due(), due()]);
  assert.deepEqual((await due()).map((j) => j.key.split(":")[0]).sort(), ["companies", "events"]);
  await pay(t, { events_limit: 100_000, companies_limit: 2000 });
  assert.equal((await due()).length, 2);
  await q("update usage_months set events = 100001 where workspace_id = $1", [t.ws]);
  assert.equal((await due()).length, 3);
});

test("a trial that ends soon is told once", async () => {
  const t = await setup();
  await t.old();
  await q("select start_plan($1, 2500, 2, 500)", [t.ws]);
  await q("select due_plan_emails()");
  await q("select due_plan_emails()");
  assert.equal(await val("select count(*)::int from jobs where workspace_id = $1 and kind = 'plan.email'", [t.ws]), 1);
});

test("companies are off until someone turns them on, and Europe stays off on its own", async () => {
  const t = await setup();
  const vid = randomUUID();
  assert.equal(await t.send({ vid }), "ok");
  assert.equal(await t.take(vid, "n-off"), "off");
  await assert.rejects(t.as("select set_companies($1, true, false)", [t.ws], t.mate), /Not allowed/);
  await t.on();
  assert.equal(await t.send({ vid }), "look");
  for (const c of ["DE", "GB", "CH", "NO"]) assert.equal(await t.send({ vid: randomUUID() }, c), "ok", c);
  const eu = randomUUID();
  await t.send({ vid: eu }, "FR");
  assert.equal(await t.take(eu, "n-eu"), "off", "asking anyway changes nothing");
  assert.equal(await t.send({ vid: randomUUID() }, null as unknown as string), "ok", "a country nobody knows counts as Europe");
  await t.on(true);
  assert.equal(await t.send({ vid: eu }, "FR"), "look");
  assert.equal(await t.send({ vid: randomUUID(), hosting: true }), "skipped");
  await t.as("select set_companies($1, false, true)", [t.ws]);
  assert.deepEqual([(await t.usage()).companies_on, (await t.usage()).companies_europe], [false, false]);
});

test("one network is looked up once for everyone, and one visitor once in 30 days", async () => {
  const [a, b] = [await setup(), await setup()];
  await a.on();
  await b.on();
  const net = randomUUID();
  const vids = await Promise.all(Array.from({ length: 8 }, async () => (await a.send({ vid: randomUUID() }), (await q<{ vid: string }>("select vid from site_visitors order by first_seen desc limit 1"))[0]!.vid)));
  const mine = await q<{ vid: string }>("select v.vid from site_visitors v join sites s on s.id = v.site_id where s.key = $1", [a.key]);
  const asked = await Promise.all(mine.map((v) => a.take(v.vid, net)));
  assert.deepEqual(asked.toSorted(), ["ask", ...Array(7).fill("wait")], `${vids.length} at once, one asks`);
  await a.answer(net, "northwind.io");
  assert.deepEqual(await Promise.all(mine.map((v) => a.take(v.vid, net))), Array(8).fill("known"));
  assert.equal((await a.usage()).companies, 1, "eight people, one company");
  assert.equal(await a.send({ vid: mine[0]!.vid }), "ok", "no second look");
  assert.equal((await b.visit("never-asked.com", net)).r, "known", "the other team's visitor needs no lookup");
  assert.equal(await val("select domain from site_companies where workspace_id = $1", [b.ws]), "northwind.io");
});

test("the count stops at the limit, exactly, however many come at once", async () => {
  const t = await setup();
  await pay(t, { companies_limit: 5 });
  await t.on();
  const got = await Promise.all(Array.from({ length: 12 }, (_, i) => t.visit(`co${i}-${n}.com`)));
  assert.deepEqual([got.filter((x) => x.r === "known").length, got.filter((x) => x.r === "full").length], [5, 7]);
  assert.equal((await t.usage()).companies, 5);
  const named = got.find((x) => x.r === "known")!;
  const again = randomUUID();
  await t.send({ vid: again });
  assert.equal(await t.take(again, named.net), "known", "one already named this month costs nothing");
  assert.equal((await t.usage()).companies, 5);
});

test("a miss, and the team's own network, name nobody and count nothing", async () => {
  const t = await setup();
  await t.on();
  const miss = await t.visit(null as unknown as string);
  const own = await t.visit(t.domain);
  assert.deepEqual([miss.r, own.r, (await t.usage()).companies], ["known", "known", 0]);
  assert.equal(await val("select count(*)::int from site_companies where workspace_id = $1", [t.ws]), 0);
});

test("the list, the score and one company's page add up", async () => {
  const t = await setup();
  await t.on();
  const hot = await t.visit("hot.io");
  await t.send({ vid: hot.vid, url: `https://${t.domain}/pricing` });
  await t.send({ vid: hot.vid, url: `https://${t.domain}/book-a-demo` });
  await t.send({ vid: hot.vid, kind: "goal", name: "demo_requested" });
  await t.visit("hot.io", hot.net);
  await t.visit("cold.io");
  await q("select save_profiles($1::jsonb)", [JSON.stringify([{ domain: "hot.io", name: "Hot Inc", industry: "Software", size: "51-200" }, { domain: "cold.io" }])]);
  assert.deepEqual(await q("select * from companies_to_profile() d where d in ('hot.io', 'cold.io')"), []);
  const rows = await t.as("select * from company_list($1)", [t.ws]);
  // 30 asked for a demo, 15 saw the demo page, 12 pricing, 10 a second person, 1 for each of the two other pages.
  assert.deepEqual(rows.map((r) => [r.domain, r.name, r.score, Number(r.people), Number(r.pageviews)]), [["hot.io", "Hot Inc", 69, 2, 4], ["cold.io", null, 1, 1, 1]]);
  assert.deepEqual((await t.as("select domain from company_list($1, 'ready')", [t.ws])).map((r) => r.domain), ["hot.io"]);
  assert.deepEqual((await t.as("select domain from company_list($1, 'all', 'HOT')", [t.ws])).map((r) => r.domain), ["hot.io"]);
  assert.deepEqual(await t.as("select domain from company_list($1, 'all', '%')", [t.ws]), []);
  const p = (await t.as<{ p: Obj }>("select company_profile($1, $2) p", [t.ws, rows[0]!.id]))[0]!.p;
  assert.equal((p.reasons as { points: number }[]).reduce((s, r) => s + r.points, 0), 69);
  assert.deepEqual([(p.pages as Obj[]).length, p.people_count, p.visits], [3, 2, 2]);
  const who = (await t.as<{ p: Obj }>("select visitor_profile($1, (select x.id from visitor_list($1) x limit 1)) p", [t.ws]))[0]!.p;
  assert.ok((who.company as Obj).domain);
  const ids = (await t.as<{ id: string }>("select id from visitor_list($1)", [t.ws])).map((r) => r.id);
  assert.equal((await t.as("select * from visitor_companies($1, $2)", [t.ws, ids])).length, 3);
});

test("a big office that only reads the blog doesn't look ready to buy", async () => {
  const t = await setup();
  await t.on();
  const first = await t.visit("crowd.io");
  for (let i = 0; i < 24; i++) await t.visit("crowd.io", first.net);
  const [row] = await t.as("select * from company_list($1)", [t.ws]);
  // 20 at most for the people and 10 at most for the pages.
  assert.deepEqual([Number(row!.people), row!.score], [25, 30]);
  assert.deepEqual(await t.as("select * from company_list($1, 'ready')", [t.ws]), []);
});

test("someone outside the team sees and changes nothing; a member can watch but not delete", async () => {
  const [t, other] = [await setup(), await setup()];
  await t.on();
  await t.visit("secret.io");
  const id = await val<string>("select id from site_companies where workspace_id = $1", [t.ws]);
  assert.deepEqual(await other.as("select * from company_list($1)", [t.ws]), []);
  assert.equal((await other.as<{ p: null }>("select company_profile($1, $2) p", [t.ws, id]))[0]!.p, null);
  assert.equal((await other.as<{ p: null }>("select company_profile($1, $2) p", [other.ws, id]))[0]!.p, null);
  assert.deepEqual(await other.as("select * from visitor_companies($1, array(select gen_random_uuid()))", [t.ws]), []);
  await assert.rejects(other.as("select watch_company($1, $2, true)", [other.ws, id]), /Not allowed/);
  await assert.rejects(other.as("select set_companies($1, false, false)", [t.ws]), /Not allowed/);
  await assert.rejects(t.as("select delete_company($1, $2)", [t.ws, id], t.mate), /Not allowed/);
  for (const table of ["workspace_plans", "usage_months", "company_months", "company_profiles", "company_networks", "site_companies", "company_watchers"]) await assert.rejects(t.as(`select * from ${table}`), /permission denied/, table);
  for (const call of ["collect('k', 'h', 'i', '{}')", "plan_usage(gen_random_uuid())", "take_company('k', gen_random_uuid(), 'n')", "answer_company('n', 'd')", "save_subscription('c', now(), '{}')", "company_points(gen_random_uuid())"]) await assert.rejects(t.as(`select ${call}`), /permission denied/, call);
  await t.as("select watch_company($1, $2, true)", [t.ws, id], t.mate);
  await t.as("select watch_company($1, $2, true)", [t.ws, id], t.mate);
  assert.equal((await t.as("select * from company_list($1, 'watched')", [t.ws], t.mate)).length, 1);
  assert.equal((await t.as("select * from company_list($1, 'watched')", [t.ws])).length, 0, "watching is each person's own");
  await t.as("select delete_company($1, $2)", [t.ws, id]);
  assert.equal(await val("select count(*)::int from site_visitors v join sites s on s.id = v.site_id where s.workspace_id = $1", [t.ws]), 1, "its visitor stays");
});

const job = (kind: string, ws: string, key: string, payload: Obj): Job => ({ id: "j", workspace_id: ws, kind, key, payload, attempts: 1, max_attempts: 5 }) as Job;

test("a watched company that comes back emails its watchers once a day, with what it read", async () => {
  const t = await setup();
  await t.on();
  const first = await t.visit("fan.io");
  const id = await val<string>("select id from site_companies where workspace_id = $1", [t.ws]);
  const alerts = () => q<{ key: string; payload: Obj }>("select key, payload from jobs where workspace_id = $1 and kind = 'company.alert'", [t.ws]);
  await t.send({ vid: first.vid, sid: randomUUID() });
  assert.equal((await alerts()).length, 0, "nobody watches it yet");
  await t.as("select watch_company($1, $2, true)", [t.ws, id], t.mate);
  await t.send({ vid: first.vid, url: `https://${t.domain}/more` });
  assert.equal((await alerts()).length, 0, "the same visit isn't coming back");
  await Promise.all(Array.from({ length: 6 }, () => t.send({ vid: first.vid, sid: randomUUID(), url: `https://${t.domain}/pricing` })));
  const [a, ...rest] = await alerts();
  assert.equal(rest.length, 0);
  const sent: Email[] = [];
  const run = (send: (e: Email) => Promise<{ id: string }>) => makeHandlers({ db: pool, send, appUrl: "https://app.test" })["company.alert"]!(job("company.alert", t.ws, a!.key, a!.payload), new AbortController().signal);
  await run(async (e) => (sent.push(e), { id: "1" }));
  assert.equal(sent.length, 1);
  assert.equal(sent[0]!.to, `${t.mate.slice(0, 8)}@${t.domain}`);
  assert.match(sent[0]!.subject, /fan\.io is back/);
  assert.match(sent[0]!.text, /\/pricing \(6 times\)/);
  await assert.rejects(run(async () => Promise.reject(new EmailError("busy", 503, true))), /busy/);
  await run(async () => Promise.reject(new EmailError("bad address", 422, false)));
  await q("delete from workspace_members where user_id = $1", [t.mate]);
  await run(async (e) => (sent.push(e), { id: "2" }));
  assert.equal(sent.length, 1, "someone who left the team gets nothing");
});

test("the plan emails go to owners and admins, and a trial or free plan email never after paying", async () => {
  const t = await setup();
  await t.old();
  await q("select start_plan($1, 2500, 2, 500)", [t.ws]);
  const sent: Email[] = [];
  const run = (payload: Obj) => makeHandlers({ db: pool, send: async (e) => (sent.push(e), { id: "1" }), appUrl: "https://app.test" })["plan.email"]!(job("plan.email", t.ws, "k", payload), new AbortController().signal);
  await run({ about: "trial", ends_at: "2026-12-25T10:00:00Z" });
  assert.deepEqual([sent.length, sent[0]!.to, sent[0]!.subject], [1, `${t.user.slice(0, 8)}@${t.domain}`, "Your PulseARR trial ends on December 25"]);
  const free = await setup();
  await q("select start_plan($1, 2500, 14, 500)", [free.ws]);
  const tell = (about: string) => makeHandlers({ db: pool, send: async (e) => (sent.push(e), { id: "1" }), appUrl: "https://app.test" })["plan.email"]!(job("plan.email", free.ws, about, { about, limit: 2500 }), new AbortController().signal);
  await tell("free-soon");
  await tell("free-used"); // not used up yet
  await free.usedUp();
  await tell("free-soon"); // too late to say it
  await tell("free-used");
  assert.deepEqual(sent.splice(1).map((e) => e.subject), ["W is close to its 2,500 free events", "W used its 2,500 free events"]);
  await pay(free);
  await tell("free-used");
  await pay(t);
  await run({ about: "trial", ends_at: "2026-12-25T10:00:00Z" });
  assert.equal(sent.length, 1);
  await run({ about: "events", limit: 1_000_000 });
  assert.match(sent[1]!.subject, /1,000,000 events/);
  assert.match(sent[1]!.text, /hello@perceptric\.com/);
});

test("new companies get their names in batches, and one that isn't found isn't asked for again", async () => {
  await q("delete from company_profiles");
  const t = await setup();
  await t.on();
  for (let i = 0; i < 30; i++) await t.visit(`bulk${i}.com`);
  const waiting = await val<number>("select count(*)::int from jobs where kind = 'company.profiles' and status = 'queued'");
  assert.equal(waiting, 1);
  const asked: string[][] = [];
  const fetch = (async (_u: unknown, init: RequestInit) => {
    const { domain } = JSON.parse(String(init.body)) as { domain: string[] };
    asked.push(domain);
    return Response.json({ status: "ok", results: { results: domain.filter((d) => d !== "bulk3.com").map((d) => ({ domain: d, name: d.toUpperCase(), industry: "Software", employee_range: "11-20" })), total: 1 } });
  }) as typeof globalThis.fetch;
  const run = (f: typeof globalThis.fetch, key = "k") => makeHandlers({ db: pool, fetch: f, moltsetsKey: () => key, log: () => {} })["company.profiles"]!({ ...job("company.profiles", t.ws, "all", {}), workspace_id: null }, new AbortController().signal);
  await run(fetch, "");
  assert.equal(asked.length, 0, "off without a key");
  await assert.rejects(run((async () => new Response("{}", { status: 429, headers: { "retry-after": "900" } })) as typeof globalThis.fetch), (e: Obj) => e.waitS === 900);
  await run(fetch);
  assert.ok(asked.every((a) => a.length <= 25));
  assert.equal(await val("select name from company_profiles where domain = 'bulk7.com'"), "BULK7.COM");
  const calls = asked.length;
  await run(fetch);
  assert.equal(asked.length, calls);
});

test("a workspace that's still paying isn't deleted by accident; one that canceled goes with everything", async () => {
  const t = await setup();
  await pay(t);
  await t.on();
  await t.visit("gone.io");
  await assert.rejects(t.as("select delete_workspace($1)", [t.ws]), /Cancel your plan first/);
  await pay(t, { ends_at: "2027-01-01T00:00:00Z" });
  await t.as("select delete_workspace($1)", [t.ws]);
  for (const table of ["workspace_plans", "usage_months", "company_months", "site_companies"]) assert.equal(await val(`select count(*)::int from ${table} where workspace_id = $1`, [t.ws]), 0, table);
});

test("old networks, empty companies and old counts are cleared, and nothing newer", async () => {
  const t = await setup();
  await t.on();
  const v = await t.visit("keep.io");
  const gone = await t.visit("empty.io");
  await q("delete from site_visitors where vid = $1", [gone.vid]);
  await q("update site_companies set created_at = now() - interval '2 days' where workspace_id = $1", [t.ws]);
  await q("update company_networks set checked_at = now() - interval '31 days' where net = $1", [gone.net]);
  await q("insert into company_months values ($1, (this_month() - interval '4 months')::date, 'old.io')", [t.ws]);
  await q("select prune_visits()");
  assert.deepEqual((await q("select domain from site_companies where workspace_id = $1", [t.ws])).map((r) => r.domain), ["keep.io"]);
  assert.deepEqual((await q("select net from company_networks where net = any($1)", [[v.net, gone.net]])).map((r) => r.net), [v.net]);
  assert.equal(await val("select count(*)::int from company_months where workspace_id = $1", [t.ws]), 2);
});
