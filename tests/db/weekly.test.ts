// The weekly email against a real database (029_check_and_report.sql): numbers worked out by hand, sent once however
// often the job or the schedule runs, never to someone who turned it off, and nobody can read another team's.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import pg from "pg";
import { EmailError, type Email, type WeeklyReport } from "../../src/lib/email.ts";
import type { Job } from "../../src/lib/jobs.ts";
import { makeHandlers } from "../../worker/handlers.ts";
import { scheduleWork } from "../../worker/schedule.ts";

const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 6 });
after(() => pool.end());
type Obj = Record<string, unknown>;
const q = async <R = Obj>(text: string, params: unknown[] = []) => (await pool.query(text, params)).rows as R[];
const FROM = "2026-12-14"; // a Monday
const signal = new AbortController().signal;
let n = 0;

async function as<R = Obj>(who: string, sql: string, params: unknown[] = []): Promise<R[]> {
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
}

/** A team of two with live Stripe data. `moves`: [customer, day, kind, amount, before]. */
async function team(moves: [string, string, string, number, number][] = [], currency = "usd") {
  const [ws, owner, mate, source] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
  const domain = `weekly${++n}.com`;
  for (const [id, role] of [[owner, "owner"], [mate, "member"]] as const) {
    await q("insert into auth.users (id, email) values ($1, $2)", [id, `${role}@${domain}`]);
    if (role === "owner") await q("insert into workspaces (id, name, currency) values ($1, 'Acme', $2)", [ws, currency]);
    await q("insert into workspace_members (workspace_id, user_id, role, email) values ($1, $2, $3, $4)", [ws, id, role, `${role}@${domain}`]);
  }
  await q("insert into sources (id, workspace_id, kind, account_id, status, created_at) values ($1, $2, 'stripe_key', $3, 'live', '2026-01-01')", [source, ws, `acct_w${n}`]);
  for (const c of new Set(moves.map((m) => m[0]))) {
    await q("insert into stripe_customers (source_id, workspace_id, id, name, raw) values ($1, $2, $3, $4, '{}')", [source, ws, `cus_${c}`, `${c} <Ltd>`]);
    const mine = moves.filter((m) => m[0] === c);
    for (const [i, m] of mine.entries())
      await q("insert into mrr_customer_days (workspace_id, source_id, customer_id, from_day, to_day, mrr, mrr_native, native_currency, rate) values ($1, $2, $3, $4, $5, $6, $6, $7, 1)", [ws, source, `cus_${c}`, m[1], mine[i + 1]?.[1] ?? null, m[4] + m[3], currency]);
  }
  for (const [c, day, kind, amount, before] of moves)
    await q(
      `insert into mrr_movements (workspace_id, source_id, customer_id, day, at, kind, amount, mrr_before, mrr_after, currency, original_amount, original_currency, rate, cause_type, cause_id)
       values ($1, $2, $3, $4::date, $4::timestamptz, $5, $6, $7, $8, $9, $6, $9, 1, 'subscription', 'sub_1')`,
      [ws, source, `cus_${c}`, day, kind, amount, before, before + amount, currency],
    );
  await q("select rebuild_mrr_daily($1, null)", [ws]);
  return { ws, owner, mate, source, domain };
}

const MOVES: [string, string, string, number, number][] = [
  ["Old", "2026-11-01", "new", 10000, 0],
  ["Gone", "2026-11-01", "new", 5000, 0],
  ["Back", "2026-11-01", "new", 3000, 0],
  ["Late", "2026-11-02", "new", 700, 0],
  ["New", "2026-12-14", "new", 9900, 0], // the first day counts
  ["Old", "2026-12-15", "expansion", 2000, 10000],
  ["Gone", "2026-12-20", "churn", -5000, 5000], // and the last
  ["Back", "2026-12-15", "churn", -3000, 3000],
  ["Back", "2026-12-17", "reactivation", 3000, 0],
  ["Late", "2026-12-21", "churn", -700, 700], // the day after doesn't
];
const report = async (ws: string) => (await q<{ r: WeeklyReport | null }>("select weekly_report($1, $2) as r", [ws, FROM]))[0]!.r;
const job = (ws: string): Job => ({ id: "x", workspace_id: ws, kind: "weekly.email", key: FROM, payload: { from: FROM }, attempts: 1, max_attempts: 5 });
function sender(answer: (e: Email) => Error | null = () => null) {
  const sent: Email[] = [];
  const send = async (e: Email) => {
    const bad = answer(e);
    if (bad) throw bad;
    sent.push(e);
    return { id: "em" };
  };
  return { sent, run: (ws: string) => makeHandlers({ db: pool, send, appUrl: "https://app.test", log: () => {} })["weekly.email"]!(job(ws), signal) };
}

test("the week's numbers, by hand", async () => {
  const t = await team(MOVES);
  const r = (await report(t.ws))!;
  // Before: 100 + 50 + 30 + 7 = $187. After: 120 + 99 + 30 + 7 = $256.
  assert.equal(Number(r.mrr_before), 18700);
  assert.equal(Number(r.mrr), 25600);
  assert.deepEqual(r.moves, {
    new: { amount: 9900, customers: 1 },
    expansion: { amount: 2000, customers: 1 },
    churn: { amount: -8000, customers: 2 },
    reactivation: { amount: 3000, customers: 1 },
  });
  assert.equal(Object.values(r.moves).reduce((a, m) => a + Number(m.amount), 0), 6900, "the changes add up to the difference");
  assert.deepEqual(r.left, [{ name: "Gone <Ltd>", amount: -5000 }], "someone who came back that week hasn't left");
  assert.equal(r.left_total, 1);
  assert.equal(r.visitors, null, "no website: not known, never zero");
});

test("where new customers came from, as Overview says it", async () => {
  const t = await team(MOVES);
  const site = randomUUID();
  const visitor = randomUUID();
  await q("insert into sites (id, workspace_id, domain) values ($1, $2, $3)", [site, t.ws, t.domain]);
  await q("insert into site_visitors (id, site_id, workspace_id, vid, first_channel, first_source, first_landing, last_channel, last_source) values ($1, $2, $3, $1, 'AI search', 'ChatGPT', '/', 'AI search', 'ChatGPT')", [visitor, site, t.ws]);
  await q("insert into site_visitor_days (visitor_id, day, site_id, workspace_id) values ($1, '2026-12-14', $2, $3), ($1, '2026-12-01', $2, $3)", [visitor, site, t.ws]);
  await q("insert into site_customers (source_id, customer_id, workspace_id, visitor_id, method, attributed) values ($1, 'cus_New', $2, $3, 'email', true)", [t.source, t.ws, visitor]);
  const r = (await report(t.ws))!;
  assert.deepEqual(r.sources, [{ label: "ChatGPT", known: true, visitors: 1, customers: 1, new_mrr: 9900 }]);
  assert.equal(r.visitors, 1);
  const screen = await as(t.owner, "select label, known, visitors::int, customers::int, new_mrr::int from breakdown($1, 'source', $2, $3) where customers > 0", [t.ws, FROM, "2026-12-20"]);
  assert.deepEqual(r.sources, screen);
});

test("each person gets one email, with the same key when the job runs again", async () => {
  const t = await team(MOVES);
  const s = sender();
  await s.run(t.ws);
  assert.deepEqual(s.sent.map((e) => e.to).sort(), [`member@${t.domain}`, `owner@${t.domain}`]);
  assert.equal(s.sent[0]!.subject, "MRR $256, up $69 last week");
  await s.run(t.ws);
  assert.equal(new Set(s.sent.map((e) => e.idempotencyKey)).size, 2, "a repeat carries the first one's keys, so nothing is sent twice");
});

test("a busy sender puts the job back; a refused address doesn't stop the others", async () => {
  const t = await team(MOVES);
  const busy = sender((e) => (String(e.to).startsWith("owner") ? new EmailError("busy", 503, true) : null));
  await assert.rejects(busy.run(t.ws), /busy/);
  assert.equal(busy.sent.length, 1);
  const refused = sender((e) => (String(e.to).startsWith("owner") ? new EmailError("bad address", 422, false) : null));
  await refused.run(t.ws);
  assert.deepEqual(refused.sent.map((e) => e.to), [`member@${t.domain}`]);
});

test("turned off means off, for that person and that workspace only", async () => {
  const t = await team(MOVES);
  const other = await team(MOVES);
  await as(t.mate, "select set_weekly_email($1, false)", [t.ws]);
  await assert.rejects(as(t.mate, "select set_weekly_email($1, false)", [other.ws]), /Not allowed/);
  await assert.rejects(as(t.mate, "update workspace_members set weekly_email = true where workspace_id = $1", [t.ws]), /permission denied/);
  const s = sender();
  await s.run(t.ws);
  await s.run(other.ws);
  assert.deepEqual(s.sent.map((e) => e.to).sort(), [`member@${other.domain}`, `owner@${other.domain}`, `owner@${t.domain}`].sort());
  await as(t.owner, "select set_weekly_email($1, false)", [t.ws]);
  await as(t.mate, "select set_weekly_email($1, true)", [t.ws]);
  s.sent.length = 0;
  await s.run(t.ws);
  assert.deepEqual(s.sent.map((e) => e.to), [`member@${t.domain}`]);
});

test("no email for a team with no revenue, one whose plan ended, or one that's gone", async () => {
  const s = sender();
  await s.run((await team()).ws);
  const ended = await team(MOVES);
  await q("insert into workspace_plans (workspace_id, trial_ends_at, companies_limit, free_from) values ($1, now() - interval '1 day', 500, -2500)", [ended.ws]);
  await s.run(ended.ws);
  await s.run(randomUUID());
  assert.equal(s.sent.length, 0);
});

test("only the server reads a report, and asking as the owner doesn't outlast the call", async () => {
  const t = await team(MOVES);
  await assert.rejects(as(t.owner, "select weekly_report($1, $2)", [t.ws, FROM]), /permission denied/);
  const c = await pool.connect();
  try {
    await c.query("begin");
    const outsider = JSON.stringify({ sub: randomUUID(), role: "authenticated" });
    await c.query("select set_config('request.jwt.claims', $1, true)", [outsider]);
    const { rows } = await c.query("select weekly_report($1, $2) as r, current_setting('request.jwt.claims') as claims", [t.ws, FROM]);
    assert.ok(rows[0].r);
    assert.equal((await c.query("select current_setting('request.jwt.claims') as claims")).rows[0].claims, outsider);
    assert.equal((await c.query("select is_member($1) as mine", [t.ws])).rows[0].mine, false);
    await c.query("rollback");
  } finally {
    c.release();
  }
});

test("queued once a week: Monday from noon, still on Tuesday, and never for a team that joined after", async () => {
  const t = await team(MOVES);
  const late = await team(MOVES);
  await q("update sources set created_at = '2026-12-21T15:00:00Z' where id = $1", [late.source]);
  const broken = await team(MOVES);
  await q("update sources set status = 'error' where id = $1", [broken.source]);
  const jobs = () => q<{ workspace_id: string; key: string; payload: Obj }>("select workspace_id, key, payload from jobs where kind = 'weekly.email' and workspace_id = any($1::uuid[]) order by key", [[t.ws, late.ws, broken.ws]]);
  for (const at of ["2026-12-20T13:00:00Z", "2026-12-21T11:59:00Z"]) await scheduleWork(pool, new Date(at));
  assert.deepEqual(await jobs(), []);
  await Promise.all(["2026-12-21T12:00:00Z", "2026-12-21T12:01:00Z", "2026-12-22T09:00:00Z"].map((at) => scheduleWork(pool, new Date(at))));
  assert.deepEqual(await jobs(), [{ workspace_id: t.ws, key: FROM, payload: { from: FROM } }]);
  await scheduleWork(pool, new Date("2026-12-23T13:00:00Z"));
  assert.equal((await jobs()).length, 1);
  await scheduleWork(pool, new Date("2026-12-28T12:00:00Z"));
  assert.deepEqual((await jobs()).map((j) => [j.workspace_id, j.key]).sort(), [[t.ws, FROM], [t.ws, "2026-12-21"], [late.ws, "2026-12-21"]].sort());
});
