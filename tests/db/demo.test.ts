// The public demo against the real database (014_demo.sql, worker/demo/): what it shows adds up, a repeated or
// interrupted refresh ends with the same rows, and demo_read can reach nothing but the demo.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import pg from "pg";
import { DEMO, DEMO_READS } from "../../src/lib/demo.ts";
import { refreshDemo } from "../../worker/demo/refresh.ts";
import type { Db } from "../../worker/pg.ts";
import { scheduleWork } from "../../worker/schedule.ts";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Set TEST_DATABASE_URL (scripts/test-db.sh does)");
const pool = new pg.Pool({ connectionString: url, max: 4 });
const db = pool as unknown as Db;
const one = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await pool.query(sql, params)).rows[0] as T;

const NOW = new Date();
const day = (ago: number) => new Date(NOW.getTime() - ago * 86_400_000).toISOString().slice(0, 10);
const MONTH = { p_from: day(29), p_to: day(0) };
// A real team beside the demo, with a visitor, a customer and money of its own.
const OTHER = { user: "a0000000-0000-4000-8000-000000000001", ws: "b0000000-0000-4000-8000-000000000001", source: "c0000000-0000-4000-8000-000000000001", site: "d0000000-0000-4000-8000-000000000001", visitor: "e0000000-0000-4000-8000-000000000001" };

/** demo_read the way PostgREST runs it: as the server's role, in a read-only transaction. */
async function read(fn: string, args: unknown = {}, role = "service_role") {
  const c = await pool.connect();
  try {
    await c.query("begin read only");
    await c.query(`set local role ${role}`);
    const { rows } = await c.query("select public.demo_read($1, $2::jsonb) as r", [fn, JSON.stringify(args)]);
    const claims = (await c.query("select current_setting('request.jwt.claims', true) as j")).rows[0].j;
    assert.ok(!claims, "who the demo reads as is put back afterwards");
    await c.query("commit");
    return rows[0].r;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}

/** Everything the demo has, as one fingerprint per table. Row counters and write times aren't part of the story. */
async function fingerprint() {
  const out: Record<string, string> = {};
  for (const t of ["sites", "site_people", "site_visitors", "site_events", "site_visitor_days", "site_customers", "sources", "stripe_customers", "stripe_subscriptions", "stripe_invoices", "stripe_charges", "stripe_events", "mrr_movements", "mrr_customer_days", "mrr_daily", "feed_items"]) {
    const drop = { site_events: " - 'id'", mrr_customer_days: " - 'id'", mrr_movements: " - 'id' - 'created_at'", feed_items: " - 'created_at'", sites: " - 'key'" }[t] ?? "";
    const r = await one<{ n: string; h: string }>(
      `select count(*) as n, md5(string_agg(j, '|' order by j)) as h from (select (to_jsonb(x) - 'updated_at' - 'received_at'${drop})::text as j from public.${t} x where workspace_id = $1) y`,
      [DEMO.workspace],
    );
    out[t] = `${r.n}:${r.h}`;
  }
  return out;
}

before(async () => {
  await pool.query("insert into auth.users (id, email) values ($1, 'real@team.example')", [OTHER.user]);
  await pool.query("insert into workspaces (id, name) values ($1, 'Real team')", [OTHER.ws]);
  await pool.query("insert into workspace_members (workspace_id, user_id, role, email) values ($1, $2, 'owner', 'real@team.example')", [OTHER.ws, OTHER.user]);
  await pool.query("insert into sources (id, workspace_id, kind, account_id, status) values ($1, $2, 'stripe_key', 'acct_real', 'live')", [OTHER.source, OTHER.ws]);
  await pool.query("insert into sites (id, workspace_id, domain) values ($1, $2, 'secret-team.example')", [OTHER.site, OTHER.ws]);
  await pool.query("insert into site_visitors (id, site_id, workspace_id, vid, first_channel, first_source, first_landing, last_channel, last_source) values ($1, $2, $3, $1, 'Referral', 'secret-source', '/secret', 'Referral', 'secret-source')", [OTHER.visitor, OTHER.site, OTHER.ws]);
  await pool.query("insert into site_visitor_days values ($1, current_date, $2, $3)", [OTHER.visitor, OTHER.site, OTHER.ws]);
  await pool.query("insert into stripe_customers (source_id, workspace_id, id, email, name, raw) values ($1, $2, 'cus_secret', 'secret@team.example', 'Secret Person', '{}')", [OTHER.source, OTHER.ws]);
  await pool.query("insert into mrr_movements (workspace_id, source_id, customer_id, day, at, kind, amount, mrr_before, mrr_after, currency, original_amount, original_currency, rate, cause_type, cause_id) values ($1, $2, 'cus_secret', current_date, now(), 'new', 77700, 0, 77700, 'usd', 77700, 'usd', 1, 'invoice', 'in_secret')", [OTHER.ws, OTHER.source]);
  await pool.query("insert into feed_items (workspace_id, source_id, customer_id, key, kind, at, amount, currency, original_amount, original_currency, object_type, object_id) values ($1, $2, 'cus_secret', 'k', 'signup', now(), 77700, 'usd', 77700, 'usd', 'invoice', 'in_secret')", [OTHER.ws, OTHER.source]);
});
after(() => pool.end());

test("before the first refresh it says it isn't ready", async () => {
  await assert.rejects(read("overview", MONTH), /isn't ready yet/);
});

test("a refresh fills it, and two more at once end with the same rows", async () => {
  const out = await refreshDemo(db, NOW);
  assert.ok(out.visitors > 28_000 && out.visitors < 36_000, `${out.visitors} visitors`);
  const first = await fingerprint();
  await Promise.all([refreshDemo(db, NOW), refreshDemo(db, NOW)]);
  assert.deepEqual(await fingerprint(), first);
});

test("a refresh that stops halfway changes nothing", async () => {
  const before = await fingerprint();
  const stops: Db = {
    query: db.query.bind(db) as Db["query"],
    connect: async () => {
      const c = await pool.connect();
      return {
        query: ((text: string, params?: unknown[]) => (text.includes("insert into public.site_visitors ") ? Promise.reject(new Error("the server stopped")) : c.query(text, params))) as Db["query"],
        release: (e) => c.release(e),
      };
    },
  };
  await assert.rejects(refreshDemo(stops, new Date(NOW.getTime() - 86_400_000)), /the server stopped/);
  assert.deepEqual(await fingerprint(), before);
});

test("the Overview, Channels and Revenue agree, and tell the story", async () => {
  const o = await read("overview", { ...MONTH, p_interval: "day" });
  const channels = (await read("channel_report", { p_by: "source", ...MONTH })) as { label: string; known: boolean; visitors: number; customers: number; new_mrr: number }[];
  const broken = (await read("breakdown", { p_by: "source", ...MONTH })) as typeof channels;
  const summary = (await read("metric_summary", MONTH)) as { metric: string; value: number }[];
  const sum = (rows: typeof channels, k: "visitors" | "customers" | "new_mrr") => rows.reduce((a, r) => a + Number(r[k] ?? 0), 0);
  for (const rows of [channels, broken]) {
    assert.equal(sum(rows, "visitors"), o.now.visitors);
    assert.equal(sum(rows, "customers"), o.now.customers);
    assert.equal(sum(rows, "new_mrr"), o.now.new_mrr);
    assert.ok(rows.filter((r) => r.customers > 0).every((r) => r.known), "every new customer has a source");
  }
  const metric = (id: string) => Number(summary.find((m) => m.metric === id)!.value);
  assert.equal(metric("new_mrr"), o.now.new_mrr);
  assert.equal(metric("new_customers"), o.now.customers);
  assert.equal(o.series.reduce((a: number, p: { new_mrr: number }) => a + p.new_mrr, 0), o.now.new_mrr);

  assert.ok(o.now.visitors > 11_000 && o.now.visitors < 14_500, `${o.now.visitors} visitors`);
  assert.ok(o.now.new_mrr > 420_000 && o.now.new_mrr < 500_000, `${o.now.new_mrr} new MRR`);
  assert.ok(o.before.new_mrr < o.now.new_mrr);
  const share = (label: string, k: "visitors" | "new_mrr") => broken.find((r) => r.label === label)![k] / o.now[k];
  assert.ok(share("ChatGPT", "visitors") < 0.07 && share("ChatGPT", "new_mrr") > 0.24, "few visitors, much of the money");
  assert.ok(share("X", "visitors") > 0.13 && share("X", "new_mrr") < 0.1, "many visitors, little of the money");
  const pages = (await read("breakdown", { p_by: "landing", ...MONTH })) as typeof channels;
  const page = (p: string) => pages.find((r) => r.label === p)!;
  assert.ok(page("/compare/acme-vs-spreadsheets").new_mrr > page("/").new_mrr && page("/compare/acme-vs-spreadsheets").visitors * 5 < page("/").visitors);
});

test("the walk-through: ChatGPT, pricing, a sign-up and $99 a month over three visits", async () => {
  const feed = (await read("feed", { p_limit: 200 })) as { id: string; kind: string; customer_id: string; amount: number }[];
  assert.ok(new Set(feed.map((f) => f.kind)).size >= 6, "the feed has most kinds of events");
  const item = feed.find((f) => f.kind === "signup" && f.customer_id === "cus_Acme0000")!;
  const m = await read("moment", { p_id: item.id });
  assert.deepEqual([m.source, m.amount], ["ChatGPT", 9900]);
  const p = await read("visitor_profile", { p_id: m.visitor });
  assert.deepEqual([p.source, p.landing, p.sessions, p.customers[0].mrr, p.customers[0].attributed], ["ChatGPT", "/compare/acme-vs-spreadsheets", 3, 9900, true]);
  const steps = (await read("visitor_journey", { p_id: m.visitor })) as { kind: string; name: string | null }[];
  assert.ok(steps.some((s) => s.name === "signup") && steps.some((s) => s.name === "checkout_started") && steps.length >= 9);
});

test("Customers and Cohorts agree with Revenue", async () => {
  const summary = (await read("metric_summary", MONTH)) as { metric: string; value: number }[];
  const metric = (id: string) => Number(summary.find((m) => m.metric === id)!.value);
  const paying = await read("customer_list", { p_status: "paying", p_limit: 5 });
  assert.deepEqual([paying.total, Number(paying.mrr), paying.rows.length], [metric("active_customers"), metric("mrr"), 5]);
  const cohorts = (await read("cohort_retention", { p_months: 36 })) as { month: number; customers: number; mrr: number; partial: boolean }[];
  assert.ok(cohorts.some((c) => c.month > 0) && cohorts.every((c) => Number(c.customers) > 0));
  const c = await read("customer_profile", { p_source: DEMO.source, p_customer: "cus_Acme0000" });
  assert.deepEqual([c.source, Number(c.mrr), c.status], ["ChatGPT", 9900, "active"]);
  assert.equal((await read("visitor_profile", { p_id: c.visitor })).customers[0].customer_id, "cus_Acme0000");
});

test("Explore agrees with the Overview, down to the customers", async () => {
  const o = await read("overview", MONTH);
  const rows = (await read("explore", { p_by: "source", ...MONTH })) as Record<string, number | string | boolean>[];
  const sum = (k: string) => rows.reduce((a, r) => a + Number(r[k]), 0);
  assert.deepEqual([sum("visitors"), sum("customers"), sum("new_mrr")], [o.now.visitors, o.now.customers, o.now.new_mrr]);
  assert.deepEqual([sum("before_visitors"), sum("before_new_mrr")], [o.before.visitors, o.before.new_mrr]);
  assert.ok(sum("people") > 0);
  const gpt = rows.find((r) => r.label === "ChatGPT")!;
  const who = await read("explore_customers", { ...MONTH, p_filters: { source: "ChatGPT" } });
  assert.deepEqual([who.total, Number(who.new_mrr)], [Number(gpt.customers), Number(gpt.new_mrr)]);
});

test("Pages has times, money and visits that agree with each other", async () => {
  const p = await read("pages", MONTH);
  assert.ok(p.views > 1000 && p.visits > 1000 && p.visit_seconds > 10 && p.one_page < p.ended);
  assert.ok(p.rows.every((r: { views: number; seconds: number | null; visitors: number }) => r.views >= r.visitors && (r.views === 0 || r.seconds !== null)));
  const pricing = p.rows.find((r: { path: string }) => r.path === "/pricing");
  const one = await read("page", { p_path: "/pricing", ...MONTH });
  assert.deepEqual([one.visitors, one.views, one.customers, Number(one.new_mrr)], [pricing.visitors, pricing.views, pricing.customers, Number(pricing.new_mrr)]);
  assert.ok(pricing.customers > 0);
  const links = (await read("links", MONTH)) as { total: number; rows: { to: string; clicks: number; new_mrr: number }[] };
  assert.ok(links.total === 5 && links.rows.every((l) => l.clicks > 10 && l.to.includes(".example/")) && links.rows.some((l) => l.new_mrr > 0), "every made-up link is used");
  const spoken = (await read("breakdown", { p_by: "language", ...MONTH })) as { label: string }[];
  assert.ok(spoken.length > 5 && spoken.every((l) => l.label), "languages");
  assert.equal(((await read("sites", {})) as { has_languages: boolean }[])[0]!.has_languages, true);
  const hours = (await read("busy_hours", MONTH)) as { visits: number }[];
  assert.ok(hours.length > 100);
});

test("every email is one that can't belong to anyone", async () => {
  const r = await one<{ n: string }>(
    "select count(*) as n from (select email from site_people where workspace_id = $1 union all select email from stripe_customers where workspace_id = $1 union all select email from workspace_members where workspace_id = $1) x where email not like '%@%.example'",
    [DEMO.workspace],
  );
  assert.equal(Number(r.n), 0);
  assert.equal((await one<{ email: null }>("select email from auth.users where id = $1", [DEMO.user])).email, null);
});

test("it answers for the demo only, whatever it's asked", async () => {
  const args: Record<string, object> = {
    overview: MONTH, breakdown: { p_by: "source", ...MONTH }, channel_report: { p_by: "landing", ...MONTH }, channel_quality: { p_by: "landing" }, visitor_list: { p_limit: 200 }, visitor_profile: { p_id: OTHER.visitor }, visitor_journey: { p_id: OTHER.visitor },
    moment: { p_id: "00000000-0000-4000-8000-000000000000" }, feed: { p_limit: 200 }, metric_summary: MONTH, metric_series: { p_metric: "mrr", p_interval: "week", ...MONTH }, metric_movements: { p_metric: "new_mrr", ...MONTH }, metric_window: { p_metric: "new_mrr", ...MONTH },
    customer_list: {}, customer_profile: { p_source: OTHER.source, p_customer: "cus_secret" }, cohort_retention: { p_months: 24 },
    explore: { p_by: "source", ...MONTH }, explore_customers: MONTH,
    pages: MONTH, page: { p_path: "/pricing", ...MONTH }, links: MONTH, on_now: {}, busy_hours: MONTH,
    sources: {}, sites: {}, workspaces: {},
  };
  assert.deepEqual(Object.keys(args).sort(), Object.keys(DEMO_READS).sort(), "every read is checked here");
  for (const [fn, a] of Object.entries(args)) {
    const text = JSON.stringify(await read(fn, { ...a, p_ws: OTHER.ws, p_site: fn === "overview" ? null : undefined }));
    assert.doesNotMatch(text, /secret|\b77700\b|Real team/i, fn);
    assert.doesNotMatch(text, /pa_[0-9a-f]{32}/, `${fn} gives no website key`);
  }
  const theirs = (await one<{ id: string }>("select id from feed_items where workspace_id = $1", [OTHER.ws])).id;
  assert.equal(await read("moment", { p_id: theirs }), null);
  assert.equal(await read("visitor_profile", { p_id: OTHER.visitor }), null);
  assert.deepEqual(await read("visitor_journey", { p_id: OTHER.visitor }), []);
  assert.equal(await read("customer_profile", { p_source: OTHER.source, p_customer: "cus_secret" }), null);
  assert.equal((await read("customer_list", { p_search: "secret" })).total, 0);
  assert.deepEqual(await read("visitor_list", { p_search: "secret" }), []);
  const elsewhere = await read("overview", { ...MONTH, p_site: OTHER.site });
  assert.ok(!elsewhere.now.visitors && !elsewhere.now.new_mrr);
  // Asked while a real person's session is set, it still answers as the demo, and gives the session back.
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: OTHER.user, role: "authenticated" })]);
    const n = (await c.query("select demo_read('workspaces') as r, is_member($1) as mine", [OTHER.ws])).rows[0];
    assert.equal(n.r.length, 1);
    assert.equal((await c.query("select is_member($1) as mine", [OTHER.ws])).rows[0].mine, true);
    assert.equal((await c.query("select is_member($1) as mine", [DEMO.workspace])).rows[0].mine, false);
    await c.query("rollback");
  } finally {
    c.release();
  }
});

test("nothing else gets through, and nothing is written", async () => {
  for (const fn of ["set_goal", "delete_visitor", "delete_site", "team", "boot", "collect", "demo_read", "stripe_customers", "", "overview; drop table sites"]) await assert.rejects(read(fn, {}), /Not in the demo/, fn);
  for (const role of ["anon", "authenticated"]) await assert.rejects(read("workspaces", {}, role), /permission denied/, role);
  const f = await one<{ provolatile: string }>("select provolatile from pg_proc where proname = 'demo_read'");
  assert.equal(f.provolatile, "s", "stable, so PostgREST runs it read-only");
});

test("the demo's channels bring customers worth different amounts, and every customer is counted", async () => {
  const rows = (await read("channel_quality", { p_by: "source" })) as { label: string; known: boolean; customers: number; after: Record<string, { old: number; kept: number; earned: number }> }[];
  const all = await one<{ n: number }>("select count(distinct customer_id)::int as n from mrr_movements where source_id = $1 and kind = 'new'", [DEMO.source]);
  assert.equal(rows.reduce((a, r) => a + r.customers, 0), all.n);
const month = (label: string) => rows.find((r) => r.label === label)!.after["1"]!;
  assert.ok(month("ChatGPT").old >= 5 && month("X").old >= 5, "enough of each to compare");
  assert.ok(month("ChatGPT").earned / month("ChatGPT").old > 2 * (month("X").earned / month("X").old), "ChatGPT's customers are worth over twice X's");
});

test("the demo shows a nightly check of the customers it has", async () => {
  const [s] = (await read("sources", {})) as { last_check: { checked: number; found: number; still: number; off: unknown[]; at: string } }[];
  const paying = await one<{ n: number }>("select count(*)::int as n from mrr_customer_days where source_id = $1 and to_day is null and mrr > 0", [DEMO.source]);
  assert.ok(paying.n > 0);
  assert.deepEqual([s!.last_check.checked, s!.last_check.found, s!.last_check.still, s!.last_check.off], [paying.n, 0, 0, []]);
  assert.ok(Number.isFinite(Date.parse(s!.last_check.at)));
});

test("no Stripe job picks the demo up, and the refresh is queued once for each part of the day", async () => {
  const at = new Date(`${day(0)}T13:00:00Z`);
  await scheduleWork(db, at);
  await scheduleWork(db, new Date(at.getTime() + 60_000));
  const { rows } = await pool.query("select kind, count(*)::int as n from jobs where workspace_id = $1 or payload ->> 'source_id' = $2 or kind = 'demo.refresh' group by kind", [DEMO.workspace, DEMO.source]);
  assert.deepEqual(rows, [{ kind: "demo.refresh", n: 1 }]);
  await scheduleWork(db, new Date(`${day(0)}T18:00:00Z`));
  assert.equal((await one<{ n: number }>("select count(*)::int as n from jobs where kind = 'demo.refresh'")).n, 2);
});
