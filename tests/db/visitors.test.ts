// Website visitors against a real database (011_visitors.sql): events twice, out of order and at the same moment,
// identify on two browsers, matching to Stripe customers whichever side arrives first, and the channel report adding
// up to the dashboard's own numbers.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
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

  const send = async (o: Obj, host = domain) => {
    const e = readEvent({ site: site.key, kind: "pageview", sid: o.vid, eid: randomUUID(), url: `https://${domain}/`, ...o }, `https://${host}`, UA)!;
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
    assert.deepEqual(p.customers, [{ customer_id: "cus_1", name: null, email: "ada@x.co", method: "email", attributed: true, mrr: 4900 }]);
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
