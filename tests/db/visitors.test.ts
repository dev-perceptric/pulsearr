// Website visitors and the Overview against a real database (011_visitors.sql to 013_breakdowns.sql): events twice, out of order and at the same moment,
// identify on two browsers, matching to Stripe customers whichever side arrives first, and the channel report adding
// up to the dashboard's own numbers.
import assert from "node:assert/strict";
import { aliasOf } from "../../src/components/critters.ts";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import pg from "pg";
import { readEvent } from "../../src/lib/visits.ts";

const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 12 });
after(() => pool.end());
type Obj = Record<string, unknown>;
const q = async <R = Obj>(text: string, params: unknown[] = []) => (await pool.query(text, params)).rows as R[];
const one = async <R = Obj>(text: string, params: unknown[] = []) => (await q<R>(text, params))[0]!;
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36";
const USER = randomUUID();
let n = 0;

/** A workspace with one website and one Stripe account. */
async function setup() {
  const ws = randomUUID();
  const src = randomUUID();
  const domain = `site${++n}.com`;
  await q("insert into auth.users (id, email) values ($1, 'o@o.co') on conflict do nothing", [USER]);
  await q("insert into workspaces (id, name) values ($1, 'W')", [ws]);
  await q("insert into workspace_members (workspace_id, user_id, role, email) values ($1, $2, 'owner', 'o@o.co')", [ws, USER]);
  await q("insert into sources (id, workspace_id, kind, account_id, status) values ($1, $2, 'stripe_key', $3, 'live')", [src, ws, `acct_${n}`]);
  const site = await one<{ id: string; key: string }>("insert into sites (workspace_id, domain) values ($1, $2) returning id, key", [ws, domain]);

  const send = async (o: Obj, host = domain, net: { country?: string; hosting?: boolean; language?: string } = {}) => {
    const e = readEvent({ site: site.key, kind: "pageview", sid: o.vid, eid: randomUUID(), url: `https://${domain}/`, ...o }, `https://${host}`, (o.ua as string) ?? UA, net)!;
    assert.ok(e, "a good event");
    return (await one<{ r: string }>("select collect($1, $2, $3, $4::jsonb) as r", [e.key, e.host, "ip", JSON.stringify(e.event)])).r;
  };
  const customer = async (id: string, o: { email?: string; created?: string; mrr?: number; vid?: string; subVid?: string; deleted?: boolean } = {}) => {
    const meta = (v?: string) => JSON.stringify({ metadata: v ? { pulsearr_visitor_id: v } : {} });
    await q(
      `insert into stripe_customers (source_id, workspace_id, id, email, created, raw, deleted) values ($1, $2, $3, $4, coalesce($5::timestamptz, now()), $6::jsonb, $7)
       on conflict (source_id, id) do update set email = excluded.email, raw = excluded.raw, deleted = excluded.deleted`,
      [src, ws, id, o.email ?? null, o.created ?? null, meta(o.vid), o.deleted ?? false],
    );
    if (o.subVid) await q("insert into stripe_subscriptions (source_id, workspace_id, id, customer_id, status, raw) values ($1, $2, $3, $4, 'active', $5::jsonb)", [src, ws, `sub_${id}`, id, meta(o.subVid)]);
    if (o.mrr) {
      await q(
        `insert into mrr_movements (workspace_id, source_id, customer_id, day, at, kind, amount, mrr_before, mrr_after, currency, original_amount, original_currency, rate, cause_type, cause_id)
         values ($1, $2, $3, current_date, now(), 'new', $4, 0, $4, 'usd', $4, 'usd', 1, 'invoice', 'in')`, [ws, src, id, o.mrr]);
      await q("insert into mrr_customer_days (workspace_id, source_id, customer_id, from_day, mrr, mrr_native, native_currency, rate) values ($1, $2, $3, current_date, $4, $4, 'usd', 1)", [ws, src, id, o.mrr]);
      await q("select rebuild_mrr_daily($1)", [ws]);
    }
    await q("select link_customer($1, $2)", [src, id]);
  };
  const link = (id: string) => one<{ vid: string; method: string; attributed: boolean } | undefined>("select v.vid, c.method, c.attributed from site_customers c join site_visitors v on v.id = c.visitor_id where c.source_id = $1 and c.customer_id = $2", [src, id]);
  const visitor = (vid: string) => one<Obj>("select * from site_visitors where site_id = $1 and vid = $2", [site.id, vid]);
  /** A read function as the signed-in owner. */
  const read = async <R = Obj>(sql: string, params: unknown[] = [], user = USER): Promise<R[]> => {
    const c = await pool.connect();
    try {
      await c.query("begin");
      await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: user, role: "authenticated" })]);
      await c.query("set local role authenticated");
      return (await c.query(sql, params)).rows as R[];
    } finally {
      await c.query("rollback");
      c.release();
    }
  };
  return { ws, src, site, domain, send, customer, link, visitor, read };
}

test("an event sent twice counts once, and fifty at the same moment make one visitor", async () => {
  const s = await setup();
  const vid = randomUUID();
  const eid = randomUUID();
  assert.equal(await s.send({ vid, eid }), "ok");
  assert.equal(await s.send({ vid, eid }), "duplicate");
  const many = randomUUID();
  await Promise.all(Array.from({ length: 50 }, (_, i) => s.send({ vid: many, eid: randomUUID(), url: `https://${s.domain}/p${i % 5}` })));
  assert.deepEqual([(await s.visitor(vid)).pageviews, (await s.visitor(vid)).sessions], [1, 1]);
  assert.deepEqual([(await s.visitor(many)).pageviews, (await s.visitor(many)).sessions], [50, 1]);
});

test("the first source never changes; a later visit updates the latest one, and a direct visit doesn't", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid, sid: randomUUID(), ref: "https://chatgpt.com" });
  await s.send({ vid, sid: randomUUID(), ref: "https://www.google.com" });
  await s.send({ vid, sid: randomUUID() });
  const v = await s.visitor(vid);
  assert.deepEqual([v.first_source, v.first_channel, v.last_source, v.sessions], ["ChatGPT", "AI search", "Google", 3]);
  assert.deepEqual((await q("select source from site_events where visitor_id = $1 order by id", [v.id])).map((r) => r.source), ["ChatGPT", "Google", "Direct"]);
});

test("only the site itself and its subdomains can send", async () => {
  const s = await setup();
  const vid = randomUUID();
  assert.equal(await s.send({ vid }, `app.${s.domain}`), "ok");
  assert.equal(await s.send({ vid }, "evil.com"), "unknown");
  assert.equal(await s.send({ vid }, `evil${s.domain}`), "unknown");
  assert.equal(await s.send({ vid, site: `pa_${"0".repeat(32)}` }), "unknown");
});

test("identify that arrives before its page view still keeps where they came from", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid, kind: "identify", user_id: "u1", email: "ada@x.co", ref: "https://claude.ai" });
  await s.send({ vid, ref: "https://claude.ai" });
  const v = await s.visitor(vid);
  assert.deepEqual([v.first_source, v.pageviews, v.sessions], ["Claude", 1, 1]);
});

test("one person on two browsers: the first browser's source gets the credit; missing traits stay", async () => {
  const s = await setup();
  const [phone, laptop] = [randomUUID(), randomUUID()];
  await s.send({ vid: phone, ref: "https://t.co" });
  await s.send({ vid: laptop });
  await s.send({ vid: laptop, kind: "identify", user_id: "u1", email: "ada@x.co", person: "Ada", props: { plan: "pro" } });
  await s.customer("cus_1", { email: "Ada@x.co", mrr: 5000 });
  assert.equal((await s.link("cus_1"))!.vid, laptop);
  await s.send({ vid: phone, kind: "identify", user_id: "u1", props: { seats: 3 } });
  assert.equal((await s.link("cus_1"))!.vid, phone, "matched again from the browser seen first");
  const p = await one("select name, email, traits from site_people where site_id = $1", [s.site.id]);
  assert.deepEqual(p, { name: "Ada", email: "ada@x.co", traits: { plan: "pro", seats: "3" } });
  const list = await s.read("select * from visitor_list($1)", [s.ws]);
  assert.equal(list.length, 1);
  assert.deepEqual([list[0]!.source, list[0]!.mrr, list[0]!.pageviews], ["X", "5000", "2"]);
});

test("a browser that belongs to one person never moves to another", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid, kind: "identify", user_id: "u1" });
  await s.send({ vid, kind: "identify", user_id: "u2" });
  const p = await one("select p.user_id from site_visitors v join site_people p on p.id = v.person_id where v.vid = $1", [vid]);
  assert.equal(p.user_id, "u1");
});

test("matching works whichever side arrives first, twice, and all at once", async () => {
  const s = await setup();
  const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()];
  // Stripe first.
  await s.customer("cus_a", { email: "a@x.co" });
  assert.equal(await s.link("cus_a"), undefined);
  await s.send({ vid: a });
  await s.send({ vid: a, kind: "identify", user_id: "a", email: "a@x.co" });
  assert.deepEqual(await s.link("cus_a"), { vid: a, method: "email", attributed: true });
  // Website first, by the id on the subscription, with no identify at all.
  await s.send({ vid: b });
  await s.customer("cus_b", { subVid: b });
  await s.customer("cus_b", {});
  assert.deepEqual(await s.link("cus_b"), { vid: b, method: "checkout", attributed: true });
  // The browser that checked out wins over an email.
  await s.send({ vid: c });
  await s.customer("cus_a", { email: "a@x.co", vid: c });
  assert.deepEqual(await s.link("cus_a"), { vid: c, method: "checkout", attributed: true });
  await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? s.send({ vid: a, kind: "identify", user_id: "a", email: `${i}@x.co` }) : q("select link_customer($1, 'cus_b')", [s.src]))));
  assert.equal((await one<{ n: string }>("select count(*) as n from site_customers where workspace_id = $1", [s.ws])).n, "2");
});

test("a customer from before the script is known, but not credited to a channel", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.customer("cus_old", { email: "old@x.co", created: "2025-01-01", mrr: 9000 });
  await s.send({ vid, ref: "https://www.google.com" });
  await s.send({ vid, kind: "identify", user_id: "old", email: "old@x.co" });
  assert.deepEqual(await s.link("cus_old"), { vid, method: "email", attributed: false });
  const rows = await s.read("select label, known, mrr from channel_report($1, 'source', current_date, current_date)", [s.ws]);
  assert.deepEqual(rows.map((r) => [r.label, r.known, r.mrr]), [["Google", true, "0"], [null, false, "9000"]]);
});

test("a customer deleted in Stripe keeps what was known about it", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid });
  await s.customer("cus_1", { vid });
  await s.customer("cus_1", { deleted: true });
  assert.equal((await s.link("cus_1"))!.vid, vid);
});

test("two workspaces with the same customer email never match across", async () => {
  const [s, other] = [await setup(), await setup()];
  const vid = randomUUID();
  await s.send({ vid });
  await s.send({ vid, kind: "identify", user_id: "a", email: "same@x.co" });
  await other.customer("cus_x", { email: "same@x.co", vid });
  assert.equal(await other.link("cus_x"), undefined);
});

test("the channel report adds up to the dashboard, whichever way it's cut", async () => {
  const s = await setup();
  for (const [i, ref] of ["https://chatgpt.com", "https://chatgpt.com", "https://t.co", ""].entries()) {
    const vid = randomUUID();
    await s.send({ vid, ref, landing: `https://${s.domain}/l${i % 2}` });
    await s.customer(`cus_${i}`, { vid, mrr: 1000 * (i + 1) + 1 });
  }
  await s.customer("cus_unknown", { email: "who@x.co", mrr: 777 });
  // One of them left today, one more came and left.
  await q("insert into mrr_movements (workspace_id, source_id, customer_id, day, at, kind, amount, mrr_before, mrr_after, currency, original_amount, original_currency, rate, cause_type, cause_id) values ($1, $2, 'cus_2', current_date, now(), 'churn', -3001, 3001, 0, 'usd', -3001, 'usd', 1, 'event', 'e')", [s.ws, s.src]);
  await q("update mrr_customer_days set mrr = 0 where source_id = $1 and customer_id = 'cus_2'", [s.src]);
  await q("select rebuild_mrr_daily($1)", [s.ws]);
  const want = await one("select metric_window($1, 'mrr', current_date - 6, current_date) as mrr, metric_window($1, 'new_mrr', current_date - 6, current_date) as new_mrr, metric_window($1, 'churned_mrr', current_date - 6, current_date) as churned, metric_window($1, 'new_customers', current_date - 6, current_date) as customers", [s.ws]);
  for (const by of ["channel", "source", "campaign", "landing"]) {
    const rows = await s.read<Record<string, string>>("select * from channel_report($1, $2, current_date - 6, current_date)", [s.ws, by]);
    const sum = (k: string) => rows.reduce((a, r) => a + Number(r[k]), 0);
    assert.deepEqual({ mrr: sum("mrr"), new_mrr: sum("new_mrr"), churned: sum("churned_mrr"), customers: sum("customers") }, { mrr: Number(want.mrr), new_mrr: Number(want.new_mrr), churned: Math.abs(Number(want.churned)), customers: Number(want.customers) }, by);
    assert.equal(sum("visitors"), 4);
  }
  const old = () => s.read<Obj>("select visitors, mrr from channel_report($1, 'channel', current_date - 500, current_date)", [s.ws]);
  assert.ok((await old()).every((r) => r.visitors !== null), "a young website has every visitor it ever had");
  await q("update sites set created_at = now() - interval '2 years' where id = $1", [s.site.id]);
  assert.ok((await old()).every((r) => r.visitors === null), "past the visitors still kept there's no count, rather than a low one");
  const ai = (await s.read<Obj>("select * from channel_report($1, 'channel', current_date, current_date)", [s.ws])).find((r) => r.label === "AI search")!;
  assert.deepEqual([ai.visitors, ai.customers, ai.mrr], ["2", "2", "3002"]);
});

test("who stays: each customer from its own first day, by hand", async () => {
  const s = await setup();
  const google = randomUUID();
  const chat = randomUUID();
  await s.send({ vid: google, ref: "https://www.google.com" });
  await s.send({ vid: chat, ref: "https://chatgpt.com" });
  /** A customer whose MRR was each `mrr` from its `day` on. */
  const life = async (id: string, vid: string | undefined, days: [string, number][]) => {
    await s.customer(id, { vid });
    for (const [i, [day, mrr]] of days.entries()) {
      const was = days[i - 1]?.[1] ?? 0;
      const kind = !i ? "new" : !mrr ? "churn" : !was ? "reactivation" : mrr > was ? "expansion" : "contraction";
      await q(`insert into mrr_movements (workspace_id, source_id, customer_id, day, at, kind, amount, mrr_before, mrr_after, currency, original_amount, original_currency, rate, cause_type, cause_id)
               values ($1, $2, $3, $4::date, $4::timestamptz, $5, $7::bigint - $6::bigint, $6, $7, 'usd', $7::bigint - $6::bigint, 'usd', 1, 'invoice', 'in')`, [s.ws, s.src, id, day, kind, was, mrr]);
      await q("insert into mrr_customer_days (workspace_id, source_id, customer_id, from_day, to_day, mrr, mrr_native, native_currency, rate) values ($1, $2, $3, $4, $5, $6, $6, 'usd', 1)", [s.ws, s.src, id, day, days[i + 1]?.[0] ?? null, mrr]);
    }
  };
  await life("cus_stay", google, [["2026-01-10", 10000]]);
  await life("cus_leave", google, [["2026-02-01", 9000], ["2026-02-15", 0]]); // 14 of February's 28 days
  await life("cus_back", google, [["2026-01-31", 5000], ["2026-02-10", 0], ["2026-04-20", 7000]]); // a month on is February 28
  await life("cus_new", google, [["2026-06-01", 4000]]); // a month on is July 1, tomorrow
  await life("cus_grow", chat, [["2026-03-30", 2000], ["2026-05-01", 3000]]); // three months on is today
  await life("cus_nobody", undefined, [["2026-01-01", 1000]]);

  type Row = { label: string | null; known: boolean; customers: number; after: Record<string, { old: number; kept: number; start_mrr: number; mrr: number; earned: number }> };
  const stays = async (by: string, today = "2026-06-30", site: string | null = null, user = USER) => (await s.read<{ r: Row[] | null }>("select channel_quality($1, $2, $3, $4) as r", [s.ws, by, site, today], user))[0]!.r;
  const rows = (await stays("source"))!;
  assert.deepEqual(rows.map((r) => [r.label, r.known, r.customers]), [["Google", true, 4], ["ChatGPT", true, 1], [null, false, 1]]);
  const [g, c, none] = rows as [Row, Row, Row];
  // One month. stay: 10000. leave: 9000 for 14 of 28 days = 4500. back: 5000 for 10 of 28 days = 1785.71.
  assert.deepEqual(g.after["1"], { old: 3, kept: 1, start_mrr: 24000, mrr: 10000, earned: 16286 });
  // Three months. stay: 30000. leave: 9000 x 14 of 89 days x 3 = 4247.19. back, to April 30: (5000 x 10 + 7000 x 10) of 89 days x 3 = 4044.94.
  assert.deepEqual(g.after["3"], { old: 3, kept: 2, start_mrr: 24000, mrr: 17000, earned: 38292 });
  // Nobody has been here six months.
  assert.deepEqual(Object.keys(g.after), ["1", "3"]);
  // ChatGPT, to today: 2000 for 32 days, then 3000 for 60, of 92 days, x 3 = 7956.52.
  assert.deepEqual(c.after["3"], { old: 1, kept: 1, start_mrr: 2000, mrr: 3000, earned: 7957 });
  assert.equal(none.after["3"]!.earned, 3000);

  assert.equal((await stays("source", "2026-07-01"))![0]!.after["1"]!.old, 4, "the day the month is up, the new one counts");
  assert.deepEqual((await stays("source", "2026-01-15"))!.map((r) => [r.label, r.customers, r.after]), [["Google", 1, {}], [null, 1, {}]], "nobody from after that day");
  for (const by of ["channel", "campaign", "landing"]) {
    const all = (await stays(by))!;
    for (const k of ["old", "kept", "start_mrr", "mrr"] as const) assert.equal(all.reduce((a, r) => a + (r.after["3"]?.[k] ?? 0), 0), rows.reduce((a, r) => a + (r.after["3"]?.[k] ?? 0), 0), `${by} ${k}: cut another way, the same customers`);
  }
  assert.deepEqual((await stays("source", "2026-06-30", s.site.id))!.map((r) => r.label), ["Google", "ChatGPT"], "one website: only customers first seen on it");
  assert.deepEqual(await stays("source", "2026-06-30", randomUUID()), []);
  assert.equal(await stays("source", "2026-06-30", null, randomUUID()), null, "someone else gets nothing");
  await assert.rejects(stays("country"), /Pick channel/);
});

test("the list pages through every row once, people and browsers together, even when they share a moment", async () => {
  const s = await setup();
  for (let i = 0; i < 23; i++) {
    const vid = randomUUID();
    await s.send({ vid });
    if (i % 3 === 0) await s.send({ vid, kind: "identify", user_id: `u${i}`, email: `u${i}@x.co` });
  }
  await q("update site_visitors set last_seen = '2026-05-01' where site_id = $1", [s.site.id]);
  await q("update site_people set last_seen = '2026-05-01' where site_id = $1", [s.site.id]);
  const seen: unknown[] = [];
  let last: Obj | undefined;
  for (;;) {
    const page = await s.read("select * from visitor_list($1, 'all', null, $2, $3, 5)", [s.ws, last?.last_seen ?? null, last?.id ?? null]);
    seen.push(...page.map((r) => r.id));
    last = page.at(-1);
    if (page.length < 5) break;
  }
  assert.equal(seen.length, 23);
  assert.equal(new Set(seen).size, 23);
  assert.equal((await s.read("select * from visitor_list($1, 'identified', null, null, null, 200)", [s.ws])).length, 8);
  assert.equal((await s.read("select * from visitor_list($1, 'all', 'U3@')", [s.ws])).length, 1);
  assert.equal((await s.read("select * from visitor_list($1, 'all', '%')", [s.ws])).length, 0, "a percent sign is just text");
});

test("an anonymous visitor has the same made-up name in the database and on the screen, and search finds it", async () => {
  for (const row of await q("select id::text as id, visitor_alias(id) as name from (select gen_random_uuid() as id from generate_series(1, 2000)) t")) assert.equal(row.name, aliasOf(String(row.id)).name);
  for (const id of ["00000000-0000-0000-0000-000000000000", "ffffffff-ffff-ffff-ffff-ffffffffffff"]) assert.equal((await q("select visitor_alias($1) as name", [id]))[0]!.name, aliasOf(id).name);

  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid });
  const [row] = await s.read("select * from visitor_list($1)", [s.ws]);
  const name = aliasOf(String(row!.id)).name;
  const find = async (text: string, show = "all") => (await s.read("select id from visitor_list($1, $2, $3)", [s.ws, show, text])).length;
  assert.equal(await find(name), 1);
  assert.equal(await find(`  ${name.toUpperCase()} `), 1);
  assert.equal(await find(name, "identified"), 0);
  assert.equal(await find("nobody here"), 0);
  // Once they say who they are, the made-up name is gone from the screen and from search.
  await s.send({ vid, kind: "identify", user_id: "u1", email: "ann@x.co" });
  assert.equal(await find(name), 0);
  assert.equal(await find("ann@"), 1);
});

test("a profile and its journey, from the person or from one of their browsers, with Stripe's events in it", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid, ref: "https://chatgpt.com", url: `https://${s.domain}/pricing` });
  await s.send({ vid, kind: "goal", name: "trial_started", props: { plan: "pro" } });
  await s.send({ vid, kind: "identify", user_id: "u1", email: "ada@x.co" });
  await s.customer("cus_1", { email: "ada@x.co", mrr: 4900 });
  await q("insert into feed_items (workspace_id, source_id, customer_id, key, kind, at, amount, currency, original_amount, original_currency, object_type, object_id) values ($1, $2, 'cus_1', 'k', 'signup', now(), 4900, 'usd', 4900, 'usd', 'invoice', 'in')", [s.ws, s.src]);
  const id = (await one<{ person_id: string; id: string }>("select id, person_id from site_visitors where vid = $1", [vid]));
  for (const ref of [id.id, id.person_id]) {
    const p = (await s.read<{ p: Obj }>("select visitor_profile($1, $2) as p", [s.ws, ref]))[0]!.p;
    assert.equal(p.id, id.person_id);
    assert.equal(p.source, "ChatGPT");
    assert.deepEqual(p.customers, [{ customer_id: "cus_1", name: null, email: "ada@x.co", method: "email", attributed: true, mrr: 4900, canceled: false }]);
    const j = await s.read("select * from visitor_journey($1, $2)", [s.ws, ref]);
    assert.deepEqual(j.map((r) => r.kind), ["signup", "identify", "goal", "pageview"]);
  }
  assert.equal((await s.read<{ p: unknown }>("select visitor_profile($1, $2) as p", [s.ws, randomUUID()]))[0]!.p, null);
});

test("deleting a person takes their browsers, events and match; deleting a site takes everything", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid });
  await s.send({ vid, kind: "identify", user_id: "u1", email: "ada@x.co" });
  await s.customer("cus_1", { email: "ada@x.co", mrr: 100 });
  await s.send({ vid: randomUUID() });
  const count = async () => (await one<{ a: string }>("select (select count(*) from site_people where site_id = $1) || ' ' || (select count(*) from site_visitors where site_id = $1) || ' ' || (select count(*) from site_events where site_id = $1) || ' ' || (select count(*) from site_customers where workspace_id = $2) as a", [s.site.id, s.ws])).a;
  assert.equal(await count(), "1 2 3 1");
  const c = await pool.connect();
  const as = async (sql: string, p: unknown[]) => {
    await c.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: USER, role: "authenticated" })]);
    await c.query("set role authenticated");
    await c.query(sql, p).finally(() => c.query("reset role"));
  };
  try {
    const { id } = await one<{ id: string }>("select id from site_visitors where vid = $1", [vid]);
    await as("select delete_visitor($1, $2)", [s.ws, id]);
    assert.equal(await count(), "0 1 1 0");
    await as("select delete_site($1)", [s.site.id]);
    await as("select delete_site($1)", [s.site.id]);
    assert.equal(await count(), "0 0 0 0");
  } finally {
    c.release();
  }
  assert.equal((await one<{ n: string }>("select count(*) as n from mrr_customer_days where workspace_id = $1", [s.ws])).n, "1", "MRR isn't touched");
});

test("clearing old rows: anonymous only, never a person's or a customer's", async () => {
  const s = await setup();
  const [anon, person, payer] = [randomUUID(), randomUUID(), randomUUID()];
  for (const vid of [anon, person, payer]) await s.send({ vid });
  await s.send({ vid: person, kind: "identify", user_id: "u1" });
  await s.customer("cus_p", { vid: payer });
  const left = async () => (await q<{ vid: string; n: string }>("select v.vid, count(e.id) as n from site_visitors v left join site_events e on e.visitor_id = v.id where v.site_id = $1 group by v.vid", [s.site.id])).reduce<Record<string, number>>((a, r) => ({ ...a, [r.vid]: Number(r.n) }), {});
  await q("update site_events set at = now() - interval '91 days' where site_id = $1", [s.site.id]);
  await q("select prune_visits(1000)");
  assert.deepEqual(await left(), { [anon]: 0, [person]: 2, [payer]: 1 });
  await q("update site_visitors set last_seen = now() - interval '14 months' where site_id = $1", [s.site.id]);
  await q("select prune_visits(1000)");
  assert.deepEqual(await left(), { [person]: 2, [payer]: 1 });
  await q("update site_events set at = now() - interval '14 months' where site_id = $1", [s.site.id]);
  await q("select prune_visits(1000)");
  assert.deepEqual(await left(), { [person]: 0, [payer]: 0 }, "the people stay, with where they came from");
  assert.equal((await one<{ n: number }>("select prune_visits(1000) as n")).n, 0);
});

test("over the daily limit the event is refused and the site says when", async () => {
  const s = await setup();
  await q("insert into rate_buckets (bucket, window_start, used) values ('collect-site:' || $1, to_timestamp(floor(extract(epoch from now()) / 86400) * 86400), 50000)", [s.site.id]);
  assert.equal(await s.send({ vid: randomUUID() }), "busy");
  assert.ok((await one("select limited_at from sites where id = $1", [s.site.id])).limited_at);
});

// ---------- The Overview (012_overview.sql) ----------

type Side = { visitors: number | null; new_mrr: number | null; customers: number | null; tracked_mrr: number | null; tracked_customers: number | null };
type Report = { since: string | null; now: Side; before: Side; series: { period: string; visitors: number | null; new_mrr: number }[]; goal: { target: number | null; new_mrr: number }; newest: { id: string; at: string } | null };
type S = Awaited<ReturnType<typeof setup>>;
const day = async (back: number) => (await one<{ d: string }>("select ((now() at time zone 'utc')::date - $1::int)::text as d", [back])).d;
const overview = async (s: S, from: number, to: number, every = "day", site: string | null = null) =>
  (await s.read<{ r: Report }>("select overview($1, $2, $3, $4, $5) as r", [s.ws, await day(from), await day(to), every, site]))[0]!.r;
/** Moves a visitor's visit of today to `back` days ago. */
const moveVisit = (vid: string, back: number) => q("update site_visitor_days d set day = (now() at time zone 'utc')::date - $2::int from site_visitors v where v.id = d.visitor_id and v.vid = $1 and d.day = (now() at time zone 'utc')::date", [vid, back]);
const daysOf = async (vid: string) => (await q("select d.day::text from site_visitor_days d join site_visitors v on v.id = d.visitor_id where v.vid = $1 order by 1", [vid])).map((r) => r.day);
/** Moves a customer's first payment to `back` days ago. */
async function movePaid(s: S, id: string, back: number) {
  await q("update mrr_movements set day = (now() at time zone 'utc')::date - $3::int, at = now() - make_interval(days => $3::int) where source_id = $1 and customer_id = $2", [s.src, id, back]);
  await q("update mrr_customer_days set from_day = (now() at time zone 'utc')::date - $3::int where source_id = $1 and customer_id = $2", [s.src, id, back]);
  await q("select rebuild_mrr_daily($1)", [s.ws]);
}

test("a day per visitor, once: events twice, out of order and thirty at once", async () => {
  const s = await setup();
  const [vid, sid, first] = [randomUUID(), randomUUID(), randomUUID()];
  await s.send({ vid, sid, kind: "identify", user_id: "u1" });
  assert.deepEqual(await daysOf(vid), [], "naming someone isn't a visit");
  await s.send({ vid, sid, eid: first });
  assert.equal(await s.send({ vid, sid, eid: first }), "duplicate");
  await s.send({ vid, sid: randomUUID() });
  assert.deepEqual(await daysOf(vid), [await day(0)]);
  const [busy, visit] = [randomUUID(), randomUUID()];
  await Promise.all(Array.from({ length: 30 }, (_, i) => s.send({ vid: busy, sid: i % 2 ? visit : randomUUID() })));
  assert.deepEqual(await daysOf(busy), [await day(0)]);
  assert.equal((await overview(s, 0, 0)).now.visitors, 2);
});

test("days from before the migration are filled in from the events, and filling in twice changes nothing", async () => {
  const s = await setup();
  const [vid, sid, named] = [randomUUID(), randomUUID(), randomUUID()];
  await s.send({ vid, sid });
  await s.send({ vid, sid, kind: "goal", name: "demo" });
  await s.send({ vid: named, kind: "identify", user_id: "u1" });
  // The visit began before midnight and went on after it.
  await q("update site_events set at = at - interval '3 days' where sid = $1 and kind = 'pageview'", [sid]);
  await q("update site_events set at = at - interval '2 days' where sid = $1 and kind = 'goal'", [sid]);
  const fill = /insert into public\.site_visitor_days[\s\S]*?do nothing;/.exec(readFileSync("supabase/migrations/012_overview.sql", "utf8"))![0];
  await q("delete from site_visitor_days where site_id = $1", [s.site.id]);
  for (let i = 0; i < 2; i++) {
    await q(fill);
    assert.deepEqual([await daysOf(vid), await daysOf(named)], [[await day(3)], []]);
  }
});

test("a visit across midnight counts once, on the day it started; someone back on three days is one visitor", async () => {
  const s = await setup();
  const [vid, late, night] = [randomUUID(), randomUUID(), randomUUID()];
  for (const back of [2, 1, 0]) {
    await s.send({ vid, sid: randomUUID() });
    await moveVisit(vid, back);
  }
  await s.send({ vid: late, sid: night });
  await moveVisit(late, 2);
  await s.send({ vid: late, sid: night }); // still the same visit after midnight
  assert.deepEqual(await daysOf(late), [await day(2)]);
  const r = await overview(s, 3, 0);
  assert.equal(r.now.visitors, 2);
  assert.deepEqual(r.series.map((p) => p.visitors), [null, 2, 1, 1], "days before the first visit have no count");
  assert.equal(r.since, await day(2));
  assert.equal((await overview(s, 1, 0)).now.visitors, 1);
  assert.equal((await overview(s, 1, 1)).before.visitors, 2, "the window before is the first day");
  assert.equal((await overview(s, 1, 0)).before.visitors, null, "and this one starts before it");
  assert.equal((await overview(s, 0, 0)).before.visitors, 1);
});

test("the Overview's money is the Revenue page's, and its visitors are the Channels page's, whichever way they're cut", async () => {
  const s = await setup();
  for (const [i, ref] of ["https://chatgpt.com", "https://chatgpt.com", "https://t.co", ""].entries()) {
    const vid = randomUUID();
    await s.send({ vid, ref });
    await moveVisit(vid, i * 2);
    await s.send({ vid, sid: randomUUID() }); // and back today
    await s.customer(`cus_${i}`, { vid, mrr: 1000 * (i + 1) + 1 });
    await movePaid(s, `cus_${i}`, i * 2);
  }
  await s.customer("cus_unknown", { email: "who@x.co", mrr: 777 });
  for (const [from, to] of [[0, 0], [6, 0], [6, 3], [29, 0], [400, 0]] as const) {
    const every = from > 100 ? "month" : "day";
    const r = await overview(s, from, to, every);
    const [a, b] = [await day(from), await day(to)];
    const want = await one("select metric_window($1, 'new_mrr', $2, $3) as mrr, metric_window($1, 'new_customers', $2, $3) as customers", [s.ws, a, b]);
    assert.deepEqual([r.now.new_mrr, r.now.customers], [Number(want.mrr), Number(want.customers)], `${from}:${to}`);
    assert.equal(r.series.reduce((x, p) => x + p.new_mrr, 0), Number(want.mrr), "the bars add up");
    const line = (await s.read("select period::text, value from metric_series($1, 'new_mrr', $2, $3, $4)", [s.ws, a, b, every])).map((p) => [p.period, Number(p.value)]);
    assert.deepEqual(r.series.map((p) => [p.period, p.new_mrr]), line, "each bar is the Revenue page's");
    for (const by of ["channel", "source", "campaign", "landing"]) {
      const rows = await s.read<Record<string, string>>("select * from channel_report($1, $2, $3, $4)", [s.ws, by, a, b]);
      const sum = (k: string) => rows.reduce((x, p) => x + Number(p[k]), 0);
      assert.deepEqual([sum("visitors"), sum("new_mrr"), sum("customers")], [r.now.visitors, r.now.new_mrr, r.now.customers], by);
    }
  }
  const before = await overview(s, 2, 0);
  const past = await one("select metric_window($1, 'new_mrr', $2, $3) as mrr", [s.ws, await day(5), await day(3)]);
  assert.equal(before.before.new_mrr, Number(past.mrr));
});

test("rates leave out customers from before the first visit", async () => {
  const s = await setup();
  await s.customer("cus_old", { mrr: 5000 });
  await movePaid(s, "cus_old", 10);
  const vid = randomUUID();
  const none = await overview(s, 29, 0);
  assert.deepEqual([none.since, none.now.visitors, none.now.new_mrr, none.now.tracked_customers], [null, null, 5000, null]);
  assert.ok(none.series.every((p) => p.visitors === null));
  await s.send({ vid });
  await moveVisit(vid, 3);
  await s.customer("cus_new", { vid, mrr: 4900 });
  const r = await overview(s, 29, 0);
  assert.deepEqual(r.now, { visitors: 1, new_mrr: 9900, customers: 2, tracked_mrr: 4900, tracked_customers: 1 });
  assert.deepEqual([r.before.visitors, r.before.tracked_mrr, r.before.new_mrr], [null, null, 0]);
});

test("one website of two: its own visitors, and only customers first seen on it", async () => {
  const s = await setup();
  const other = await one<{ id: string; key: string }>("insert into sites (workspace_id, domain) values ($1, $2) returning id, key", [s.ws, `other-${s.domain}`]);
  const [a, b] = [randomUUID(), randomUUID()];
  await s.send({ vid: a, ref: "https://chatgpt.com" });
  await s.send({ vid: b, site: other.key, url: `https://other-${s.domain}/`, ref: "https://t.co" }, `other-${s.domain}`);
  await s.customer("cus_a", { vid: a, mrr: 1000 });
  await s.customer("cus_b", { vid: b, mrr: 2000 });
  await s.customer("cus_x", { mrr: 4000 });
  const pick = async (site: string | null) => {
    const r = await overview(s, 6, 0, "day", site);
    const rows = await s.read("select label, known, visitors, new_mrr, mrr from channel_report($1, 'source', current_date - 6, current_date, $2) order by 1", [s.ws, site]);
    const people = await s.read("select id from visitor_list($1, 'all', null, null, null, 50, null, $2)", [s.ws, site]);
    return [r.now.visitors, r.now.new_mrr, r.series.reduce((x, p) => x + p.new_mrr, 0), rows.map((x) => `${x.label}:${x.visitors}:${x.new_mrr}:${x.mrr}`), people.length];
  };
  assert.deepEqual(await pick(s.site.id), [1, 1000, 1000, ["ChatGPT:1:1000:1000"], 1]);
  assert.deepEqual(await pick(other.id), [1, 2000, 2000, ["X:1:2000:2000"], 1]);
  assert.deepEqual(await pick(null), [2, 7000, 7000, ["ChatGPT:1:1000:1000", "X:1:2000:2000", "null:0:4000:4000"], 2]);
  assert.equal((await overview(s, 6, 0, "day", other.id)).before.new_mrr, null, "matched money has nothing to compare with before the first visit");
});

test("the list by first source: a person counts by their first browser", async () => {
  const s = await setup();
  const [phone, laptop, anon] = [randomUUID(), randomUUID(), randomUUID()];
  await s.send({ vid: phone, ref: "https://chatgpt.com" });
  await s.send({ vid: laptop, ref: "https://t.co" });
  for (const vid of [phone, laptop]) await s.send({ vid, kind: "identify", user_id: "u1", email: "ada@x.co" });
  await s.send({ vid: anon, ref: "https://t.co" });
  const list = async (source: string | null) => (await s.read("select source, person from visitor_list(p_ws => $1, p_source => $2)", [s.ws, source])).map((r) => `${r.source}:${r.person}`).sort();
  assert.deepEqual(await list("ChatGPT"), ["ChatGPT:true"]);
  assert.deepEqual(await list("X"), ["X:false"]);
  assert.deepEqual(await list("Nobody"), []);
  assert.deepEqual(await list(null), ["ChatGPT:true", "X:false"]);
  assert.deepEqual(await s.read("select distinct canceled from visitor_list($1)", [s.ws]), [{ canceled: false }]);
});

test("days go after 13 months, and a range past them has no visitor count", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid });
  await moveVisit(vid, 430);
  await s.send({ vid, sid: randomUUID() });
  await q("update sites set created_at = now() - interval '2 years' where id = $1", [s.site.id]);
  await q("select prune_visits(1000)");
  assert.deepEqual(await daysOf(vid), [await day(0)]);
  assert.equal((await overview(s, 500, 0, "month")).now.visitors, null);
  assert.equal((await overview(s, 0, 0)).now.visitors, 1);
});

test("the goal: owners and admins set and remove it, and it counts the last 30 days whatever the range", async () => {
  const s = await setup();
  await s.customer("cus_1", { mrr: 5000 });
  await movePaid(s, "cus_1", 29);
  await s.customer("cus_2", { mrr: 7000 });
  await movePaid(s, "cus_2", 30);
  assert.deepEqual((await overview(s, 0, 0)).goal, { target: null, new_mrr: 5000 });
  const c = await pool.connect();
  const as = async (user: string, amount: number | null) => {
    await c.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: user, role: "authenticated" })]);
    await c.query("set role authenticated");
    await c.query("select set_goal($1, $2)", [s.ws, amount]).finally(() => c.query("reset role"));
  };
  try {
    const max = randomUUID();
    await q("insert into auth.users (id, email) values ($1, 'max@o.co')", [max]);
    await q("insert into workspace_members (workspace_id, user_id, role, email) values ($1, $2, 'member', 'max@o.co')", [s.ws, max]);
    await as(USER, 600000);
    assert.deepEqual((await overview(s, 0, 0)).goal, { target: 600000, new_mrr: 5000 });
    await assert.rejects(as(max, 1), /Not allowed/);
    await assert.rejects(as(randomUUID(), 1), /Not allowed/);
    await assert.rejects(as(USER, 0), /above zero/);
    await as(USER, null);
    assert.equal((await overview(s, 0, 0)).goal.target, null);
  } finally {
    c.release();
  }
});

test("a new customer and a canceled one, with the same address after the customer is counted again", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid, ref: "https://chatgpt.com" });
  await s.send({ vid, kind: "identify", user_id: "u1", email: "ada@x.co", person: "Ada" });
  await s.customer("cus_1", { email: "ada@x.co", created: "2025-01-01" });
  const hours = (n: number) => new Date(Date.now() - n * 3_600_000).toISOString();
  const move = (kind: string, at: string, amount: number) => ({ day: at.slice(0, 10), at, kind, amount, mrr_before: amount > 0 ? 0 : -amount, mrr_after: amount > 0 ? amount : 0, currency: "usd", original_amount: amount, original_currency: "usd", rate: 1, cause_type: "event", cause_id: "e" });
  const item = (kind: string, at: string, amount: number) => ({ key: `${kind}:cus_1:${at.slice(0, 10)}`, kind, at, amount, currency: "usd", original_amount: amount, original_currency: "usd", object_type: "event", object_id: "e" });
  const [start, end] = [hours(24 * 200), hours(3)];
  const build = () =>
    q("select replace_customer_mrr($1, $2, 'cus_1', $3::jsonb, '[]', $4::jsonb)", [s.ws, s.src, JSON.stringify([move("new", start, 4900), move("churn", end, -4900)]), JSON.stringify([item("signup", start, 4900), item("cancel", end, -4900)])]);
  await build();
  const ids = async () => (await s.read("select id, kind from feed($1)", [s.ws])).map((r) => [r.kind, r.id]);
  const first = await ids();
  await build();
  assert.deepEqual(await ids(), first, "the ids stay");

  const state = async () => (await s.read("select canceled from visitor_list($1)", [s.ws])).map((r) => r.canceled);
  assert.deepEqual(await state(), [true]);
  const profile = (await s.read<{ v: { customers: Obj[] } }>("select visitor_profile($1, (select person_id from site_visitors where vid = $2)) as v", [s.ws, vid]))[0]!.v;
  assert.equal(profile.customers[0]!.canceled, true);

  const moment = async (kind: string, ws = s.ws) => (await s.read<{ m: Obj }>("select moment($1, $2) as m", [ws, first.find((f) => f[0] === kind)![1]]))[0]!.m;
  const person = (await one("select person_id from site_visitors where vid = $1", [vid])).person_id;
  const won = await moment("signup");
  assert.deepEqual([won.name, won.email, won.amount, won.source, won.channel, won.visitor, won.feedback], ["Ada", "ada@x.co", 4900, null, null, person, null], "a customer from before their first visit gets no source");
  await q("update site_customers set attributed = true where source_id = $1", [s.src]);
  assert.equal((await moment("signup")).source, "ChatGPT");
  const sub = (id: string, ended: string, details: Obj) => q("insert into stripe_subscriptions (source_id, workspace_id, id, customer_id, status, ended_at, raw) values ($1, $2, $3, 'cus_1', 'canceled', $4, $5)", [s.src, s.ws, id, ended, JSON.stringify({ cancellation_details: details })]);
  await sub("sub_a", hours(24 * 90), { feedback: "unused", comment: null });
  await sub("sub_b", end, { feedback: "too_expensive", comment: null });
  const lost = await moment("cancel");
  assert.deepEqual([lost.amount, lost.feedback, lost.comment, Date.parse(String(lost.since))], [-4900, "too_expensive", null, Date.parse(start)]);
  assert.equal(await moment("cancel", randomUUID()), null);
  assert.equal((await overview(s, 6, 0)).newest, null, "too long ago to celebrate");
  await q("update feed_items set at = now() where source_id = $1 and kind = 'signup'", [s.src]);
  assert.equal((await overview(s, 6, 0)).newest!.id, first.find((f) => f[0] === "signup")![1]);
});

// ---------- Breakdowns and filters (013_breakdowns.sql) ----------

const DIMS = ["channel", "source", "campaign", "landing", "country", "device", "browser", "os"];
const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";
type Part = { label: string | null; known: boolean; visitors: string | null; customers: string; new_mrr: string };
const breakdown = (s: S, by: string, from = 6, to = 0, site: string | null = null, filters: Obj | null = null) =>
  s.read<Part>("select * from breakdown($1, $2, (now() at time zone 'utc')::date - $3::int, (now() at time zone 'utc')::date - $4::int, $5, $6::jsonb)", [s.ws, by, from, to, site, filters && JSON.stringify(filters)]);
const filtered = async (s: S, filters: Obj | null, site: string | null = null) => (await s.read<{ r: Report }>("select overview($1, $2, $3, 'day', $4, $5::jsonb) as r", [s.ws, await day(6), await day(0), site, filters && JSON.stringify(filters)]))[0]!.r;
const sums = (rows: Part[]) => ["visitors", "customers", "new_mrr"].map((k) => rows.reduce((a, r) => a + Number(r[k as keyof Part]), 0));
const lines = (rows: Part[]) => rows.map((r) => `${r.known ? r.label : "(no visit)"}:${r.visitors}:${r.customers}:${r.new_mrr}`);

test("every breakdown adds up to the Overview, with any filter, and most money comes first", async () => {
  const s = await setup();
  const [a, b, c, d] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  await s.send({ vid: a, ref: "https://chatgpt.com" }, undefined, { country: "DE" });
  await s.send({ vid: b, ref: "https://www.google.com", ua: PHONE }, undefined, { country: "DE" });
  await s.send({ vid: c, ref: "https://www.google.com" }, undefined, { country: "US" });
  await s.send({ vid: d, landing: `https://${s.domain}/pricing?utm_source=x&utm_campaign=launch` });
  await s.send({ vid: a, sid: randomUUID() }, undefined, { country: "DE" }); // back the same day: still one visitor
  await s.customer("cus_a", { vid: a, mrr: 1000 });
  await s.customer("cus_b", { vid: b, mrr: 5000 });
  await s.customer("cus_x", { mrr: 4000 });

  assert.deepEqual(lines(await breakdown(s, "country")), ["DE:2:2:6000", "US:1:0:0", "null:1:0:0", "(no visit):0:1:4000"]);
  assert.deepEqual(lines(await breakdown(s, "source")), ["Google:2:1:5000", "ChatGPT:1:1:1000", "X:1:0:0", "(no visit):0:1:4000"]);
  const picks: (Obj | null)[] = [null, {}, { country: "DE" }, { country: null }, { campaign: null }, { campaign: "launch" }, { country: "DE", device: "Phone" }, { source: "Google", country: "US" }, { country: "FR" }];
  for (const f of picks) {
    const { now } = await filtered(s, f);
    for (const by of DIMS) assert.deepEqual(sums(await breakdown(s, by, 6, 0, null, f)), [now.visitors, now.customers, now.new_mrr], `${by} with ${JSON.stringify(f)}`);
  }
  assert.deepEqual([(await filtered(s, { country: "DE" })).now.visitors, (await filtered(s, { country: "DE" })).now.new_mrr], [2, 6000]);
  assert.deepEqual(lines(await breakdown(s, "source", 6, 0, null, { country: "DE" })), ["Google:1:1:5000", "ChatGPT:1:1:1000"]);
  const phone = await filtered(s, { device: "Phone" });
  assert.deepEqual([phone.series.reduce((x, p) => x + p.new_mrr, 0), phone.goal.new_mrr], [5000, 10000], "the goal still counts everyone");
  // The channel report and the breakdown count the same visitors and money.
  const report = await s.read<Part>("select label, known, visitors, customers, new_mrr from channel_report($1, 'source', (now() at time zone 'utc')::date - 6, (now() at time zone 'utc')::date)", [s.ws]);
  assert.deepEqual(lines(report).sort(), lines(await breakdown(s, "source")).sort());
});

test("a breakdown of one website, and days before it", async () => {
  const s = await setup();
  const other = await one<{ id: string; key: string }>("insert into sites (workspace_id, domain) values ($1, $2) returning id, key", [s.ws, `other-${s.domain}`]);
  const [a, b] = [randomUUID(), randomUUID()];
  await s.send({ vid: a }, undefined, { country: "DE" });
  await s.send({ vid: b, site: other.key, url: `https://other-${s.domain}/` }, `other-${s.domain}`, { country: "US" });
  await s.customer("cus_b", { vid: b, mrr: 2000 });
  await s.customer("cus_x", { mrr: 4000 });
  assert.deepEqual(lines(await breakdown(s, "country", 6, 0, other.id)), ["US:1:1:2000"]);
  assert.deepEqual(lines(await breakdown(s, "country", 6, 0, s.site.id, { country: "US" })), []);
  await moveVisit(a, 3);
  assert.deepEqual(lines(await breakdown(s, "country", 4, 2)), ["DE:1:0:0"]);
});

test("a filter nobody knows is refused rather than showing everyone", async () => {
  const s = await setup();
  for (const f of ['{"contry":"DE"}', '{"country":1}', '["DE"]', '"DE"']) {
    await assert.rejects(s.read("select overview($1, current_date, current_date, 'day', null, $2::jsonb)", [s.ws, f]), /Unknown filter/);
    await assert.rejects(s.read("select * from breakdown($1, 'country', current_date, current_date, null, $2::jsonb)", [s.ws, f]), /Unknown filter/);
  }
  await assert.rejects(s.read("select * from breakdown($1, 'email', current_date, current_date)", [s.ws]), /break down by/);
});

test("the country is the latest one known, and an event without one leaves it", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid });
  assert.equal((await s.visitor(vid)).country, null);
  await s.send({ vid }, undefined, { country: "DE" });
  await s.send({ vid });
  assert.equal((await s.visitor(vid)).country, "DE");
  const eid = randomUUID();
  await s.send({ vid, eid }, undefined, { country: "FR" });
  await s.send({ vid }, undefined, { country: "US" });
  assert.equal(await s.send({ vid, eid }, undefined, { country: "FR" }), "duplicate");
  assert.equal((await s.visitor(vid)).country, "US", "an old event sent again changes nothing");
});

test("a browser on a rented server doesn't count until someone signs in there", async () => {
  const s = await setup();
  const [bot, person] = [randomUUID(), randomUUID()];
  const server = { country: "US", hosting: true };
  assert.equal(await s.send({ vid: bot }, undefined, server), "skipped");
  assert.equal(await s.send({ vid: bot, kind: "goal", name: "signup" }, undefined, server), "skipped");
  assert.equal(await s.visitor(bot), undefined);
  assert.equal(await s.send({ vid: person, ref: "https://claude.ai" }, undefined, server), "skipped");
  assert.equal(await s.send({ vid: person, ref: "https://claude.ai", kind: "identify", user_id: "u1", email: "ada@x.co" }, undefined, server), "ok");
  assert.equal(await s.send({ vid: person, ref: "https://claude.ai" }, undefined, server), "ok");
  const v = await s.visitor(person);
  assert.deepEqual([v.first_source, v.pageviews, v.country], ["Claude", 1, "US"]);
  assert.deepEqual(lines(await breakdown(s, "source")), ["Claude:1:0:0"]);
});

// ---------- Explore and saved views (020_explore.sql) ----------

type Cell = { label: string | null; known: boolean } & Record<"visitors" | "people" | "customers" | "new_mrr" | "before_visitors" | "before_people" | "before_customers" | "before_new_mrr" | "tracked_customers" | "tracked_mrr", string | null>;
type Buyers = { total: number; new_mrr: number; rows: { customer_id: string; new_mrr: number; source: string | null; visitor: string | null }[] };
const explore = (s: S, by: string, from = 6, to = 0, site: string | null = null, filters: Obj | null = null) =>
  s.read<Cell>("select * from explore($1, $2, (now() at time zone 'utc')::date - $3::int, (now() at time zone 'utc')::date - $4::int, $5, $6::jsonb)", [s.ws, by, from, to, site, filters && JSON.stringify(filters)]);
const buyers = async (s: S, from: number, to: number, filters: Obj | null = null, site: string | null = null) =>
  (await s.read<{ r: Buyers }>("select explore_customers($1, $2, $3, $4, $5::jsonb) as r", [s.ws, await day(from), await day(to), site, filters && JSON.stringify(filters)]))[0]!.r;
const added = (rows: Cell[], k: keyof Cell) => (rows.some((r) => r[k] === null) ? null : rows.reduce((a, r) => a + Number(r[k]), 0));

test("Explore adds up for every pair of splits, now and before, down to the customers", async () => {
  const s = await setup();
  const plan = [
    { ref: "https://chatgpt.com", country: "DE", back: 1, mrr: 1000, signed: 1 },
    { ref: "https://www.google.com", country: "DE", ua: PHONE, back: 2, mrr: 5000, signed: 5 },
    { ref: "https://www.google.com", country: "US", back: 5, mrr: 2500, signed: null },
    { landing: "utm", back: 8, mrr: 0, signed: 2 },
    { ref: "", back: 8, mrr: 0, signed: null },
    { ref: "", back: 0, mrr: 0, signed: null },
  ];
  for (const [i, p] of plan.entries()) {
    const vid = randomUUID();
    const net = p.country ? { country: p.country } : {};
    await s.send({ vid, ...(p.ref ? { ref: p.ref } : {}), ...(p.ua ? { ua: p.ua } : {}), ...(p.landing ? { landing: `https://${s.domain}/pricing?utm_source=x&utm_campaign=launch` } : {}) }, undefined, net);
    if (p.signed !== null) {
      await s.send({ vid, kind: "identify", user_id: `u${i}`, email: `u${i}@x.co` }, undefined, net);
      await q("update site_people set first_seen = now() - make_interval(days => $2::int) where site_id = $1 and user_id = $3", [s.site.id, p.signed, `u${i}`]);
    }
    if (p.mrr) {
      await s.customer(`cus_${i}`, { vid, mrr: p.mrr });
      await movePaid(s, `cus_${i}`, p.back);
    }
    await moveVisit(vid, p.back);
  }
  await s.customer("cus_x", { mrr: 4000 }); // nobody saw them come
  await s.customer("cus_y", { mrr: 300 });
  await movePaid(s, "cus_y", 4);

  const o = (await s.read<{ r: Report }>("select overview($1, $2, $3) as r", [s.ws, await day(3), await day(0)]))[0]!.r;
  for (const by of DIMS) {
    const rows = await explore(s, by, 3, 0);
    assert.deepEqual([added(rows, "visitors"), added(rows, "customers"), added(rows, "new_mrr")], [o.now.visitors, o.now.customers, o.now.new_mrr], by);
    assert.deepEqual([added(rows, "before_visitors"), added(rows, "before_customers"), added(rows, "before_new_mrr")], [o.before.visitors, o.before.customers, o.before.new_mrr], `${by}, before`);
    assert.deepEqual([added(rows, "people"), added(rows, "before_people")], [2, 1], `${by}, people`);
    assert.deepEqual([added(rows, "tracked_customers"), added(rows, "tracked_mrr")], [o.now.tracked_customers, o.now.tracked_mrr], `${by}: rates count the customers the Overview's do`);
    const old = await breakdown(s, by, 3, 0);
    const now = rows.filter((r) => Number(r.visitors) + Number(r.customers) > 0);
    assert.deepEqual(lines(now as unknown as Part[]).sort(), lines(old).sort(), `${by} is the same split the Overview shows`);
    for (const r of rows) {
      if (!r.known) continue;
      const only = { [by]: r.label };
      const who = await buyers(s, 3, 0, only);
      assert.deepEqual([who.total, who.new_mrr, who.rows.reduce((a, x) => a + x.new_mrr, 0)], [Number(r.customers), Number(r.new_mrr), Number(r.new_mrr)], `customers behind ${by} ${r.label}`);
      for (const then of DIMS) {
        const parts = await explore(s, then, 3, 0, null, only);
        assert.ok(parts.every((x) => x.known));
        for (const k of ["visitors", "people", "customers", "new_mrr", "before_visitors", "before_people", "before_customers", "before_new_mrr"] as const) assert.equal(added(parts, k), Number(r[k]), `${by} ${r.label} then ${then}: ${k}`);
      }
    }
  }
  const all = await buyers(s, 3, 0);
  assert.deepEqual([all.total, all.new_mrr], [o.now.customers, o.now.new_mrr]);
  assert.deepEqual(all.rows.map((r) => [r.customer_id, r.source, r.visitor !== null]), [["cus_1", "Google", true], ["cus_x", null, false], ["cus_0", "ChatGPT", true]], "most new MRR first");
});

test("before is unknown when it began ahead of the first visit, and a row that's only from before waits for it", async () => {
  const s = await setup();
  const vid = randomUUID();
  await s.send({ vid, ref: "https://chatgpt.com" });
  await moveVisit(vid, 3);
  await s.send({ vid: randomUUID(), ref: "https://t.co" });
  const names = async (from: number) => (await explore(s, "source", from, 0)).map((r) => `${r.label}:${r.visitors}:${r.before_visitors}`);
  assert.deepEqual(await names(1), ["X:1:0", "ChatGPT:0:1"]);
  assert.deepEqual(await names(2), ["X:1:null"]);
  await s.customer("cus_old", { mrr: 5000 });
  await movePaid(s, "cus_old", 10);
  await s.customer("cus_late", { mrr: 700 });
  const [o, late] = [await overview(s, 29, 0), await explore(s, "source", 29, 0)];
  assert.deepEqual([added(late, "customers"), added(late, "tracked_customers"), added(late, "tracked_mrr")], [2, 1, 700], "someone from before the first visit isn't in a rate");
  assert.deepEqual([o.now.customers, o.now.tracked_customers, o.now.tracked_mrr], [2, 1, 700]);
  await q("update sites set created_at = now() - interval '2 years' where id = $1", [s.site.id]);
  assert.ok((await explore(s, "source", 500, 0)).every((r) => r.visitors === null), "older than what's kept has no count");
});

test("a person counts once in Explore, by their first browser, however often they're named", async () => {
  const s = await setup();
  const [phone, laptop] = [randomUUID(), randomUUID()];
  await s.send({ vid: phone, ref: "https://chatgpt.com" });
  await s.send({ vid: laptop, ref: "https://t.co" });
  for (const vid of [laptop, phone, laptop]) await s.send({ vid, kind: "identify", user_id: "u1" });
  assert.deepEqual((await explore(s, "source", 0, 0)).map((r) => [r.label, r.people]).sort(), [["ChatGPT", "1"], ["X", "0"]]);
  assert.deepEqual((await explore(s, "device", 0, 0, null, { source: "X" })).map((r) => r.people), ["0"]);
});

test("Explore keeps to one website, and refuses what it doesn't know", async () => {
  const s = await setup();
  const other = await one<{ id: string; key: string }>("insert into sites (workspace_id, domain) values ($1, $2) returning id, key", [s.ws, `other-${s.domain}`]);
  const [a, b] = [randomUUID(), randomUUID()];
  await s.send({ vid: a, ref: "https://chatgpt.com" });
  await s.send({ vid: b, site: other.key, url: `https://other-${s.domain}/`, ref: "https://t.co" }, `other-${s.domain}`);
  await s.customer("cus_a", { vid: a, mrr: 1000 });
  await s.customer("cus_b", { vid: b, mrr: 2000 });
  await s.customer("cus_x", { mrr: 4000 });
  assert.deepEqual((await explore(s, "source", 0, 0, other.id)).map((r) => `${r.label}:${r.visitors}:${r.new_mrr}`), ["X:1:2000"]);
  assert.deepEqual((await buyers(s, 0, 0, null, other.id)).rows.map((r) => r.customer_id), ["cus_b"]);
  await assert.rejects(explore(s, "email"), /break down by/);
  await assert.rejects(explore(s, "source", 6, 0, null, { contry: "DE" }), /Unknown filter/);
  await assert.rejects(buyers(s, 6, 0, { contry: "DE" }), /Unknown filter/);
});

test("a saved view: a retry saves it once, and only its maker or an admin deletes it", async () => {
  const s = await setup();
  const people = Object.fromEntries(await Promise.all(["member", "member", "admin"].map(async (role, i) => {
    const id = randomUUID();
    await q("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@o.co`]);
    await q("insert into workspace_members (workspace_id, user_id, role, email) values ($1, $2, $3, $4)", [s.ws, id, role, `${id}@o.co`]);
    return [["max", "mia", "ada"][i]!, id];
  }))) as Record<"max" | "mia" | "ada", string>;
  const as = async (user: string, sql: string, params: unknown[]) => {
    const c = await pool.connect();
    try {
      await c.query("begin");
      await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: user, role: "authenticated" })]);
      await c.query("set local role authenticated");
      const { rows } = await c.query(sql, params);
      await c.query("commit");
      return rows as Obj[];
    } catch (e) {
      await c.query("rollback");
      throw e;
    } finally {
      c.release();
    }
  };
  const save = (user: string, id: string, name = "Pages that sell") => as(user, "select save_view($1, $2, $3, 'by=landing')", [s.ws, id, name]);
  const drop = (user: string, id: string) => as(user, "select delete_view($1)", [id]);
  const seen = async (user: string) => (await as(user, "select name from saved_views where workspace_id = $1 order by created_at", [s.ws])).map((r) => r.name);
  const [a, b, stranger] = [randomUUID(), randomUUID(), randomUUID()];
  await q("insert into auth.users (id, email) values ($1, 'cat@o.co')", [stranger]);
  await Promise.all([save(people.max, a, " Pages that sell "), save(people.max, a), save(people.max, a)]);
  await save(people.max, b, "Second");
  assert.deepEqual(await seen(people.mia), ["Pages that sell", "Second"]);
  assert.deepEqual(await seen(stranger), []);
  await assert.rejects(save(stranger, randomUUID()), /Not allowed/);
  await assert.rejects(save(people.max, randomUUID(), "  "), /up to 80/);
  await assert.rejects(as(people.max, "insert into saved_views (id, workspace_id, name, query) values (gen_random_uuid(), $1, 'x', '')", [s.ws]), /permission denied/);
  await assert.rejects(drop(people.mia, a), /Ask whoever saved it/);
  await drop(stranger, a);
  assert.equal((await seen(people.mia)).length, 2, "someone outside changes nothing");
  await drop(people.max, a);
  await drop(people.max, a);
  await drop(people.ada, b);
  assert.deepEqual(await seen(people.mia), []);
  await q("insert into saved_views (id, workspace_id, name, query) select gen_random_uuid(), $1, 'v', '' from generate_series(1, 49)", [s.ws]);
  const last = await Promise.allSettled([save(people.max, randomUUID()), save(people.mia, randomUUID())]);
  assert.deepEqual(last.map((r) => r.status).sort(), ["fulfilled", "rejected"], "two at once can't both take the last place");
});

// ---------- Pages, time on page, now and busy hours (023_pages.sql) ----------

type PageRow = { path: string; visitors: number; views: number; seconds: number | null; stops: number; lefts: number; customers: number; new_mrr: number };
type PagesRead = Record<"views" | "visits" | "visit_views" | "ended" | "one_page" | "total", number> & { before_views: number | null; visit_seconds: number | null; rows: PageRow[] };
type Flow = { path: string | null; n: number }[];
type PageRead = Record<"visitors" | "views" | "stops" | "reading" | "customers" | "new_mrr", number> & { seconds: number | null; days: { day: string; views: number }[]; before: Flow; after: Flow; rows: { customer_id: string }[] };
const pages = async (s: S, from = 6, to = 0, site: string | null = null, filters: Obj | null = null) =>
  (await s.read<{ r: PagesRead }>("select pages($1, $2, $3, $4, $5::jsonb) as r", [s.ws, await day(from), await day(to), site, filters && JSON.stringify(filters)]))[0]!.r;
const page = async (s: S, path: string, from = 6, to = 0, filters: Obj | null = null) =>
  (await s.read<{ r: PageRead }>("select page($1, $2, $3, $4, null, $5::jsonb) as r", [s.ws, path, await day(from), await day(to), filters && JSON.stringify(filters)]))[0]!.r;
const time = async (s: S, vid: string, eid: string, seconds: number, host = s.domain, key = s.site.key) =>
  (await one<{ r: string }>("select collect_time($1, $2, 'ip', $3::jsonb) as r", [key, host, JSON.stringify({ vid, eid, seconds })])).r;
const near = (a: number | null, b: number | null, what: string) => assert.ok(a === b || Math.abs(Number(a) - Number(b)) < 1e-6, `${what}: ${a} is ${b}`);

test("time on page: the longest one stays, whatever the order, and never counts as an event", async () => {
  const s = await setup();
  const [vid, eid] = [randomUUID(), randomUUID()];
  assert.equal(await time(s, vid, eid, 9), "ok", "before its page view arrived: dropped");
  await s.send({ vid, eid });
  const used = async () => Number((await one<{ events: string }>("select events from usage_months where workspace_id = $1", [s.ws])).events);
  const limit = async () => (await q("select * from rate_buckets where bucket = $1", [`collect-site:${s.site.id}`]))[0];
  const [events, bucket] = [await used(), await limit()];
  const seconds = async () => (await one<{ seconds: number | null }>("select seconds from site_events where site_id = $1 and eid = $2", [s.site.id, eid])).seconds;
  assert.equal(await seconds(), null);
  await Promise.all([30, 12, 45, 45, 3].map((n) => time(s, vid, eid, n)));
  assert.equal(await seconds(), 45);
  await time(s, vid, eid, 99_999);
  assert.equal(await seconds(), 1800, "30 minutes at most");
  assert.deepEqual([await used(), await limit()], [events, bucket], "a plan's count and the website's daily limit don't move");
  assert.equal((await s.visitor(vid)).pageviews, 1);

  const next = randomUUID();
  await s.send({ vid, eid: next });
  assert.equal(await time(s, vid, next, 7, "evil.com"), "unknown");
  const other = await setup();
  assert.equal(await time(s, vid, next, 7, other.domain, other.site.key), "ok", "another website's key finds nothing");
  await time(s, randomUUID(), next, 7);
  const goal = randomUUID();
  await s.send({ vid, eid: goal, kind: "goal", name: "x" });
  await time(s, vid, goal, 7);
  assert.equal((await one<{ n: string }>("select count(*) as n from site_events where site_id = $1 and seconds is not null", [s.site.id])).n, "1");
  await q("delete from site_visitors where site_id = $1", [s.site.id]);
  assert.equal(await time(s, vid, next, 7), "ok", "after its visitor was deleted: dropped");
});

test("Pages counts what a second, slower count finds, over random visits that cross midnight", async () => {
  const s = await setup();
  let seed = 7;
  const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const PATHS = ["/", "/pricing", "/blog/a", "/blog/b", "/signup"];
  const [from, to] = [await day(6), await day(2)];
  const [t0, t1] = [Date.parse(from), Date.parse(to) + 86_400_000];
  type V = { visitor: string; source: string; sid: string; at: number; path: string; seconds: number | null };
  const all: V[] = [];
  for (let i = 0; i < 120; i++) {
    const [vid, source] = [randomUUID(), i % 3 ? "Google" : "ChatGPT"];
    const { id } = await one<{ id: string }>(
      "insert into site_visitors (site_id, workspace_id, vid, first_channel, first_source, first_landing, last_channel, last_source, first_seen) values ($1, $2, $3, 'x', $4, '/', 'x', $4, now() - interval '20 days') returning id", [s.site.id, s.ws, vid, source]);
    for (let v = 0; v < 1 + Math.floor(r() * 3); v++) {
      const sid = randomUUID();
      // From a day before the range to a day after it, with plenty near midnight.
      let at = r() < 0.4 ? t0 + 86_400_000 * Math.floor(r() * 6) - 200_000 + r() * 400_000 : t0 - 86_400_000 + r() * (t1 - t0 + 2 * 86_400_000);
      for (let p = 0; p < 1 + Math.floor(r() * 5); p++) {
        all.push({ visitor: id, source, sid, at: Math.round(at), path: PATHS[Math.floor(r() * 5)]!, seconds: r() < 0.8 ? Math.floor(r() * 200) : null });
        at += 5_000 + r() * 120_000;
      }
    }
  }
  await q(
    "insert into site_events (site_id, workspace_id, visitor_id, eid, sid, at, kind, path, seconds) select $1, $2, x.visitor, gen_random_uuid(), x.sid, to_timestamp(x.at / 1000.0), 'pageview', x.path, x.seconds from jsonb_to_recordset($3::jsonb) as x (visitor uuid, sid uuid, at numeric, path text, seconds int) order by random()",
    [s.site.id, s.ws, JSON.stringify(all)]);
  const inside = (at: number) => at >= t0 && at < t1;
  for (const source of [null, "ChatGPT"]) {
    const mine = all.filter((e) => !source || e.source === source).sort((a, b) => a.at - b.at);
    const visits = [...Map.groupBy(mine, (e) => e.sid).values()];
    const got = await pages(s, 6, 2, null, source && { source });
    const began = visits.filter((v) => inside(v[0]!.at));
    const timed = began.filter((v) => v.every((e) => e.seconds !== null));
    const seen = mine.filter((e) => inside(e.at));
    assert.ok(visits.some((v) => inside(v[0]!.at) !== inside(v.at(-1)!.at)), "some visits cross an end of the range");
    assert.deepEqual([got.views, got.visits, got.visit_views, got.ended, got.one_page], [seen.length, began.length, began.flat().length, began.length, began.filter((v) => v.length === 1).length]);
    near(got.visit_seconds, timed.flat().reduce((a, e) => a + e.seconds!, 0) / timed.length, "time per visit");
    assert.equal(got.rows.length, 5);
    for (const path of PATHS) {
      const [row, detail] = [got.rows.find((x) => x.path === path)!, await page(s, path, 6, 2, source && { source })];
      const views = seen.filter((e) => e.path === path);
      const known = views.filter((e) => e.seconds !== null);
      const avg = known.length ? known.reduce((a, e) => a + e.seconds!, 0) / known.length : null;
      const people = new Set(views.map((e) => e.visitor)).size;
      assert.deepEqual([row.visitors, row.views, detail.visitors, detail.views], [people, views.length, people, views.length], path);
      near(row.seconds, avg, `${path} time`);
      near(detail.seconds, avg, `${path} time on its own page`);
      assert.equal(row.lefts, visits.filter((v) => v.at(-1)!.path === path && inside(v.at(-1)!.at)).length, `${path} left`);
      assert.deepEqual([detail.days.length, detail.days.reduce((a, d) => a + d.views, 0)], [5, views.length]);
      // Loading a page again is one stop.
      const stops = visits.flatMap((v) => {
        const once = v.filter((e, i) => e.path !== v[i - 1]?.path);
        return once.flatMap((e, i) => (e.path === path && inside(e.at) ? [{ before: once[i - 1]?.path ?? null, after: once[i + 1]?.path ?? null }] : []));
      });
      assert.deepEqual([detail.stops, row.stops], [stops.length, stops.length]);
      for (const k of ["before", "after"] as const) {
        assert.ok(detail[k].every((x) => x.path !== path && x.n === stops.filter((y) => y[k] === x.path).length), `${path} ${k}`);
        assert.equal(detail[k].reduce((a, x) => a + x.n, 0), stops.length, "four other pages and the ends are all of them");
      }
    }
  }
  assert.equal((await pages(s, 1, 1)).before_views, null, "no visits were counted by day here, so there's nothing to compare with");
  await assert.rejects(pages(s, 120, 0), /90 days/);
  await assert.rejects(page(s, "/", 120, 0), /90 days/);
  await assert.rejects(pages(s, 6, 0, null, { contry: "DE" }), /Unknown filter/);
});

test("a page's new MRR is from everyone who saw it before paying, on any of their browsers, once each", async () => {
  const s = await setup();
  const [laptop, phone] = [randomUUID(), randomUUID()];
  const at = (path: string) => ({ url: `https://${s.domain}${path}` });
  await s.send({ vid: phone, ...at("/blog"), ref: "https://chatgpt.com" });
  await s.send({ vid: phone, kind: "identify", user_id: "u1", email: "u1@x.co" });
  await s.send({ vid: laptop, ...at("/pricing") });
  await s.send({ vid: laptop, ...at("/pricing") });
  await s.send({ vid: laptop, kind: "identify", user_id: "u1", email: "u1@x.co" });
  await s.customer("cus_1", { vid: laptop, mrr: 5000 });
  await s.send({ vid: laptop, ...at("/app") }); // after paying
  await s.send({ vid: randomUUID(), ...at("/pricing") });
  await s.customer("cus_2", { mrr: 900 }); // never seen
  const of = async (f: Obj | null = null) => Object.fromEntries((await pages(s, 6, 0, null, f)).rows.map((x) => [x.path, `${x.customers}:${x.new_mrr}`]));
  assert.deepEqual(await of(), { "/blog": "1:5000", "/pricing": "1:5000", "/app": "0:0" });
  const detail = await page(s, "/pricing");
  assert.deepEqual([detail.customers, detail.new_mrr, detail.rows.map((x) => x.customer_id)], [1, 5000, ["cus_1"]]);
  assert.deepEqual([(await page(s, "/app")).customers, (await page(s, "/nope")).views], [0, 0]);
  // Everyone here came a moment ago, so nobody has left and nothing says they did.
  const now = await pages(s);
  assert.deepEqual([now.ended, now.one_page, now.rows.every((x) => x.lefts === 0)], [0, 0, true]);
  assert.equal(detail.reading + detail.after.reduce((a, x) => a + x.n, 0), detail.stops);

  // Seen weeks ago, paid today: the page still shows, with nobody on it these days.
  await q("update site_events set at = at - interval '20 days' where site_id = $1 and path = '/blog'", [s.site.id]);
  const blog = (await pages(s)).rows.find((x) => x.path === "/blog")!;
  assert.deepEqual([blog.visitors, blog.views, blog.new_mrr, blog.seconds], [0, 0, 5000, null]);
});

test("who's on now: one line a person, paying first, gone after 5 minutes", async () => {
  const s = await setup();
  const now = async (site: string | null = null) => (await s.read<{ r: { total: number; paying: number; rows: { name: string | null; path: string; mrr: number }[] } }>("select on_now($1, $2) as r", [s.ws, site]))[0]!.r;
  assert.deepEqual(await now(), { total: 0, paying: 0, rows: [] });
  const [a, b, c, gone] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  for (const vid of [a, b]) {
    await s.send({ vid, url: `https://${s.domain}/first` });
    await s.send({ vid, kind: "identify", user_id: "u1", person: "Ada" });
  }
  await s.send({ vid: a, url: `https://${s.domain}/billing` });
  await s.customer("cus_1", { vid: a, mrr: 4900 });
  await s.send({ vid: c, url: `https://${s.domain}/pricing` });
  await s.send({ vid: gone });
  await q("update site_visitors set last_seen = now() - interval '6 minutes' where vid = $1", [gone]);
  const r = await now(s.site.id);
  assert.deepEqual([r.total, r.paying, r.rows.map((x) => `${x.name}:${x.path}:${x.mrr}`)], [2, 1, ["Ada:/billing:4900", "null:/pricing:0"]]);
});

test("busy hours count visits in the reader's own time, once each", async () => {
  const s = await setup();
  const [vid, sid] = [randomUUID(), randomUUID()];
  await s.send({ vid, sid });
  await s.send({ vid, sid, url: `https://${s.domain}/two` });
  await s.send({ vid, sid: randomUUID() });
  const monday = await one<{ d: string }>("select (date_trunc('week', now() at time zone 'utc') - interval '7 days')::date::text as d");
  await q("update site_events set at = ($2 || ' 03:30Z')::timestamptz where site_id = $1", [s.site.id, monday.d]);
  const hours = (tz: string) => s.read("select * from busy_hours($1, $2, $3, $4)", [s.ws, new Date(Date.parse(monday.d) - 3 * 86_400_000).toISOString().slice(0, 10), monday.d, tz]);
  assert.deepEqual(await hours("UTC"), [{ dow: 1, hour: 3, visits: "2" }]);
  assert.deepEqual(await hours("America/New_York").then((x) => x.map((h) => [h.dow, h.visits])), [[7, "2"]], "still Sunday evening there");
  assert.deepEqual(await hours("Etc/Unknown"), await hours("UTC"), "a time zone this database doesn't have is UTC");
});

test("links to other websites: clicks, people and the MRR of those who used one before paying, and never a plan's events", async () => {
  const s = await setup();
  const links = async (f: Obj | null = null) => (await s.read<{ r: { total: number; rows: Obj[] } }>("select links($1, current_date - 6, current_date, null, $2) as r", [s.ws, f && JSON.stringify(f)]))[0]!.r;
  assert.deepEqual(await links(), { total: 0, rows: [] });
  const [laptop, phone, other] = [randomUUID(), randomUUID(), randomUUID()];
  for (const vid of [laptop, phone]) {
    await s.send({ vid });
    await s.send({ vid, kind: "identify", user_id: "u1", email: "u1@x.co" });
  }
  await s.send({ vid: other, ref: "https://chatgpt.com" });
  const used = async () => (await one<{ n: string }>("select coalesce(sum(events), 0) as n from usage_months where workspace_id = $1", [s.ws])).n;
  const before = await used();
  const click = (vid: string, href: string, eid = randomUUID()) => s.send({ vid, eid, kind: "link", href });
  const twice = randomUUID();
  assert.equal(await click(phone, "https://g2.com/acme?x=1", twice), "ok");
  assert.equal(await click(phone, "https://g2.com/acme?x=1", twice), "duplicate");
  await click(laptop, "https://www.g2.com/acme/");
  await click(other, "https://g2.com/acme");
  await click(other, "https://cal.com/acme");
  assert.equal(await used(), before, "a plan's count doesn't move");
  await s.customer("cus_1", { vid: laptop, mrr: 5000 });
  await click(laptop, "https://late.com"); // after paying
  const all = await links();
  assert.equal(all.total, 3);
  assert.deepEqual(all.rows.map((r) => `${r.to} ${r.visitors} ${r.clicks} ${r.customers} ${r.new_mrr}`), ["g2.com/acme 3 3 1 5000", "cal.com/acme 1 1 0 0", "late.com 1 1 0 0"]);
  assert.deepEqual((await links({ source: "ChatGPT" })).rows.map((r) => `${r.to} ${r.visitors} ${r.new_mrr}`), ["cal.com/acme 1 0", "g2.com/acme 1 0"]);
  const p = await pages(s);
  assert.deepEqual([p.views, (await s.visitor(other)).pageviews], [3, 1], "a click isn't a page view");
  const steps = await s.read<{ kind: string; props: Obj }>("select kind, props from visitor_journey($1, $2)", [s.ws, (await s.visitor(other)).id]);
  assert.deepEqual(steps.filter((x) => x.kind === "link").map((x) => x.props.to), ["cal.com/acme", "g2.com/acme"]);
  await assert.rejects(s.read("select links($1, current_date - 120, current_date)", [s.ws]), /90 days/);
});

test("languages: split, filtered and explored like the rest, adding up to the same total", async () => {
  const s = await setup();
  const has = async () => (await one<{ h: boolean }>("select has_languages as h from sites where id = $1", [s.site.id])).h;
  const [de, en, old] = [randomUUID(), randomUUID(), randomUUID()];
  await s.send({ vid: old });
  assert.equal(await has(), false);
  await s.send({ vid: de }, s.domain, { language: "de" });
  assert.equal(await has(), true, "at once, however lately the website was heard from");
  await s.send({ vid: en }, s.domain, { language: "de" });
  await s.send({ vid: en }, s.domain, { language: "en" });
  await s.send({ vid: en }); // the switch went off again
  assert.equal((await s.visitor(en)).language, "en", "the latest one known");
  await s.customer("cus_1", { vid: de, mrr: 3000 });
  const rows = async (fn: string, f: Obj | null = null) =>
    (await s.read<Obj>(`select label, visitors, new_mrr from ${fn}($1, 'language', current_date - 6, current_date, null, $2)`, [s.ws, f && JSON.stringify(f)])).map((r) => `${r.label}:${r.visitors}:${r.new_mrr}`);
  assert.deepEqual(await rows("breakdown"), ["de:1:3000", "en:1:0", "null:1:0"]);
  assert.deepEqual(await rows("explore"), await rows("breakdown"));
  assert.deepEqual([await rows("breakdown", { language: "de" }), await rows("breakdown", { language: null })], [["de:1:3000"], ["null:1:0"]]);
  // The other splits still split.
  assert.deepEqual((await s.read<Obj>("select label from breakdown($1, 'os', current_date - 6, current_date)", [s.ws])).map((r) => r.label), ["macOS"]);
  const profile = (await s.read<{ r: { browsers: Obj[] } }>("select visitor_profile($1, $2) as r", [s.ws, (await s.visitor(de)).id]))[0]!.r;
  assert.equal(profile.browsers[0]!.language, "de");
  await assert.rejects(q("update site_visitors set language = 'german' where site_id = $1", [s.site.id]), /site_visitors_language/);
});
