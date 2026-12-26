// The MCP server's side of the database (017_mcp.sql): who a token speaks for, when it stops, and that it can't reach
// another workspace.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import pg from "pg";
import { hashOf, newSecret } from "../../src/lib/mcp/oauth.ts";

const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 6 });
after(() => pool.end());
const val = async <T>(text: string, params: unknown[] = []) => Object.values((await pool.query(text, params)).rows[0] ?? {})[0] as T;
const URI = "https://claude.ai/api/mcp/auth_callback";
const h = () => hashOf(newSecret());

async function team() {
  const ws = randomUUID();
  await pool.query("insert into workspaces (id, name) values ($1, 'W')", [ws]);
  const add = async (role: string) => {
    const id = randomUUID();
    await pool.query("insert into auth.users (id, email) values ($1, $2)", [id, `${id}@a.test`]);
    await pool.query("insert into workspace_members (workspace_id, user_id, role, email) values ($1, $2, $3, $4)", [ws, id, role, `${id}@a.test`]);
    return id;
  };
  return { ws, owner: await add("owner"), mate: await add("member") };
}
const newApp = () => val<string>("select mcp_register('Claude', $1)", [[URI]]);
async function connect(ws: string, user: string) {
  const [app, code, access, refresh] = [await newApp(), h(), h(), h()];
  await pool.query("select mcp_allow($1, $2, $3, $4, 'ch', $5)", [app, user, ws, code, URI]);
  const swap = (o: { app?: string; ch?: string; uri?: string; a?: string; r?: string } = {}) =>
    val<boolean>("select mcp_exchange($1, $2, $3, $4, $5, $6)", [o.app ?? app, code, o.ch ?? "ch", o.uri ?? URI, o.a ?? access, o.r ?? refresh]);
  return { app, access, refresh, swap };
}
const session = (t: string) => val<{ workspace: string } | null>("select mcp_session($1)", [t]);
const read = (t: string, fn: string, args: object = {}) => val<Record<string, unknown>>("select mcp_read($1, $2, $3)", [t, fn, JSON.stringify(args)]);
const renew = (app: string, old: string, a = h(), r = h()) => val<boolean>("select mcp_refresh($1, $2, $3, $4)", [app, old, a, r]);
/** As a signed-in person. */
async function as<T>(user: string, text: string, params: unknown[]): Promise<T[]> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: user, role: "authenticated" })]);
    await c.query("set local role authenticated");
    const r = await c.query(text, params);
    await c.query("commit");
    return r.rows as T[];
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}

test("a code works once, for its own app, address and challenge", async () => {
  const t = await team();
  const c = await connect(t.ws, t.owner);
  assert.equal(await c.swap({ app: await newApp() }), false);
  assert.equal(await c.swap({ ch: "other" }), false);
  assert.equal(await c.swap({ uri: "https://evil.test/" }), false);
  assert.equal(await c.swap(), true);
  assert.equal((await session(c.access))?.workspace, "W");
  assert.equal(await c.swap({ a: h(), r: h() }), false);
  assert.equal(await session(c.access), null, "a code used twice ends the connection");
});

test("only a member can be connected", async () => {
  const [a, b] = [await team(), await team()];
  await assert.rejects(connect(a.ws, b.owner), /Not allowed/);
});

test("a refresh token is replaced; a retry works, and an old copy ends the connection", async () => {
  const t = await team();
  const c = await connect(t.ws, t.owner);
  await c.swap();
  const next = h();
  assert.equal(await renew(await newApp(), c.refresh), false, "another app's");
  assert.equal(await renew(c.app, c.access), false, "not a refresh token");
  assert.equal(await renew(c.app, c.refresh, next), true);
  assert.equal(await renew(c.app, c.refresh), true, "again within the minute");
  assert.ok(await session(next));
  await pool.query("update mcp_tokens set used_at = now() - interval '2 minutes' where hash = $1", [c.refresh]);
  assert.equal(await renew(c.app, c.refresh), false);
  assert.equal(await session(next), null);
});

test("tokens run out, and refresh or code tokens can't read", async () => {
  const t = await team();
  const c = await connect(t.ws, t.owner);
  await c.swap();
  await assert.rejects(read(c.refresh, "workspace"), /Not allowed/);
  await pool.query("update mcp_tokens set expires_at = now() - interval '1 second' where hash = $1", [c.access]);
  assert.equal(await session(c.access), null);
  await assert.rejects(read(c.access, "workspace"), /Not allowed/);
});

test("reads stay in the connection's workspace, whatever is asked for", async () => {
  const [a, b] = [await team(), await team()];
  await pool.query("insert into sites (workspace_id, domain, created_by) values ($1, 'a-site.com', $2), ($3, 'b-site.com', $4)", [a.ws, a.owner, b.ws, b.owner]);
  const visitor = await val<string>(
    "insert into site_visitors (workspace_id, site_id, vid, first_channel, first_source, first_landing, last_channel, last_source) select $1, id, gen_random_uuid(), 'Search', 'Google', '/', 'Search', 'Google' from sites where domain = 'b-site.com' returning id",
    [b.ws],
  );
  const c = await connect(a.ws, a.mate);
  await c.swap();
  const days = { p_from: "2026-12-01", p_to: "2026-12-24" };
  assert.deepEqual(((await read(c.access, "workspace", { p_ws: b.ws })).websites as { domain: string }[]).map((s) => s.domain), ["a-site.com"]);
  await assert.rejects(read(c.access, "overview", { ...days, p_website: "b-site.com" }), /isn't in this workspace/);
  assert.equal(await read(c.access, "visitor_profile", { p_id: visitor }), null);
  assert.deepEqual(await read(c.access, "visitor_journey", { p_id: visitor }), []);
  assert.deepEqual(await read(c.access, "visitor_list", { p_ws: b.ws, p_limit: 10 }), []);
  for (const [fn, args] of [["metric_summary", days], ["metric_series", { ...days, p_metric: "mrr", p_interval: "month" }], ["metric_movements", { ...days, p_metric: "mrr" }], ["breakdown", { ...days, p_by: "source" }], ["explore_customers", days], ["pages", days], ["page", { ...days, p_path: "/" }], ["on_now", {}], ["feed", { p_limit: 5 }]] as const) await read(c.access, fn, args);
  await assert.rejects(read(c.access, "team_members"), /Unknown read/);
  // Every table and row of B's is out of reach, and B's own connection does see it.
  const d = await connect(b.ws, b.owner);
  await d.swap();
  const own = await read(d.access, "visitor_profile", { p_id: visitor });
  assert.equal(own.id, visitor);
  assert.ok(!("company" in own), "company names stay in PulseARR");
});

test("someone who leaves the workspace loses it at once", async () => {
  const t = await team();
  const c = await connect(t.ws, t.mate);
  await c.swap();
  await pool.query("delete from workspace_members where user_id = $1", [t.mate]);
  assert.equal(await session(c.access), null);
  await assert.rejects(read(c.access, "workspace"), /Not allowed/);
  assert.equal(await renew(c.app, c.refresh), false);
});

test("a workspace that needs a plan stops the reads and says so", async () => {
  const t = await team();
  const c = await connect(t.ws, t.owner);
  await c.swap();
  await pool.query("insert into workspace_plans (workspace_id, trial_ends_at, companies_limit, free_from) values ($1, now() - interval '1 day', 500, -2500)", [t.ws]);
  await assert.rejects(read(c.access, "workspace"), /needs a plan/);
});

test("people see and end their own connections; owners everyone's", async () => {
  const [t, other] = [await team(), await team()];
  const [own, mates] = [await connect(t.ws, t.owner), await connect(t.ws, t.mate)];
  await own.swap();
  await mates.swap();
  const list = (u: string) => as<{ id: string; mine: boolean }>(u, "select * from mcp_apps($1)", [t.ws]);
  assert.equal((await list(t.owner)).length, 2);
  assert.equal((await list(t.mate)).length, 1);
  assert.equal((await list(other.owner)).length, 0);
  const [owners] = (await list(t.owner)).filter((a) => a.mine);
  const [mateApp] = await list(t.mate);
  await assert.rejects(as(t.mate, "select mcp_disconnect($1)", [owners.id]), /Not allowed/);
  await assert.rejects(as(other.owner, "select mcp_disconnect($1)", [owners.id]), /Not allowed/);
  await as(t.owner, "select mcp_disconnect($1)", [mateApp.id]);
  assert.equal(await session(mates.access), null);
  await pool.query("select mcp_revoke($1)", [own.refresh]);
  assert.equal(await session(own.access), null, "an app can end its own");
});

test("signed-in people can't call or read the server's side", async () => {
  const { owner } = await team();
  for (const s of ["mcp_clients", "mcp_grants", "mcp_tokens"]) await assert.rejects(as(owner, `select * from ${s}`, []), /permission denied/);
  for (const s of ["mcp_register('x', '{a}')", "mcp_client(gen_random_uuid())", "mcp_session('x')", "mcp_revoke('x')", "mcp_read('x', 'workspace')", "mcp_issue(gen_random_uuid(), 'a', 'b')", "mcp_refresh(gen_random_uuid(), 'a', 'b', 'c')", "mcp_exchange(gen_random_uuid(), 'a', 'b', 'c', 'd', 'e')", "mcp_allow(gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'a', 'b', 'c')"])
    await assert.rejects(as(owner, `select ${s}`, []), /permission denied/, s);
});
