// The MCP server's rules without a database: which requests to connect are right, and what the tools answer.
import assert from "node:assert/strict";
import { test } from "node:test";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { backTo, challengeOf, goodRedirect, readAsk, readRegistration, readTokenAsk, sameRedirect } from "../src/lib/mcp/oauth.ts";
import { pulseServer, spanOf, type Read } from "../src/lib/mcp/tools.ts";

const APP = "https://app.pulsearr.com";
const ID = "0f0e0d0c-1111-4222-8333-444455556666";
const URI = "https://claude.ai/api/mcp/auth_callback";
const client = { id: ID, name: "Claude", redirect_uris: [URI, "http://localhost:3118/callback"] };
const ask = { client_id: ID, redirect_uri: URI, response_type: "code", code_challenge: challengeOf("v"), code_challenge_method: "S256", state: "s", resource: `${APP}/mcp` };

test("addresses an app may be sent back to", () => {
  for (const ok of [URI, "http://localhost:9/callback", "http://127.0.0.1/x", "http://[::1]:5/x"]) assert.ok(goodRedirect(ok), ok);
  for (const no of ["http://claude.ai/x", "javascript:alert(1)", "myapp://x", "https://a:b@c.com/", "https://c.com/#x", "http://localhost.evil.test/", "", "/x"]) assert.ok(!goodRedirect(no), no);
  assert.ok(sameRedirect(client.redirect_uris, "http://localhost:50001/callback"), "a new port each time");
  for (const no of ["http://localhost:3118/other", "http://127.0.0.1:3118/callback", `${URI}/`, `${URI}?x=1`, "https://claude.ai:444/api/mcp/auth_callback"]) assert.ok(!sameRedirect(client.redirect_uris, no), no);
});

test("an app's name is one plain line, and it needs a good address", () => {
  assert.equal(readRegistration({ client_name: "Cl\u202eau\u0000de\n ", redirect_uris: [URI] })?.name, "Claude");
  assert.equal(readRegistration({ redirect_uris: [URI] })?.name, "An app without a name");
  for (const no of [null, {}, { redirect_uris: [] }, { redirect_uris: ["http://evil.test/"] }, { redirect_uris: [URI, "javascript:1"] }]) assert.equal(readRegistration(no), null);
});

test("a request to connect", () => {
  assert.ok("ask" in readAsk(ask, client, APP));
  assert.ok("ask" in readAsk({ ...ask, resource: `${APP}/mcp/` }, client, APP));
  assert.deepEqual(readAsk(ask, null, APP), { error: "app" });
  assert.deepEqual(readAsk({ ...ask, redirect_uri: "https://evil.test/" }, client, APP), { error: "address" }, "never followed");
  const back = (o: object) => new URL((readAsk({ ...ask, ...o }, client, APP) as { back: string }).back).searchParams.get("error");
  assert.equal(back({ response_type: "token" }), "unsupported_response_type");
  assert.equal(back({ code_challenge: undefined }), "invalid_request");
  assert.equal(back({ code_challenge_method: "plain" }), "invalid_request");
  assert.equal(back({ resource: "https://other.test/mcp" }), "invalid_target");
  assert.equal(backTo("https://a.test/cb?k=1", APP, "s&t", { code: "c" }), "https://a.test/cb?k=1&code=c&state=s%26t&iss=https%3A%2F%2Fapp.pulsearr.com");
});

test("a request for tokens", () => {
  const f = (o: Record<string, string>) => readTokenAsk(new URLSearchParams(o), APP);
  const code = { grant_type: "authorization_code", client_id: ID, code: "c", redirect_uri: URI, code_verifier: "v".repeat(43) };
  assert.deepEqual(f(code), { client: ID, code: "c", verifier: "v".repeat(43), uri: URI });
  assert.deepEqual(f({ grant_type: "refresh_token", client_id: ID, refresh_token: "r" }), { client: ID, refresh: "r" });
  assert.deepEqual(f({ ...code, client_id: "x" }), { error: "invalid_client" });
  assert.deepEqual(f({ ...code, code_verifier: "short" }), { error: "invalid_request" });
  assert.deepEqual(f({ ...code, resource: "https://other.test" }), { error: "invalid_target" });
  assert.deepEqual(f({ ...code, grant_type: "password" }), { error: "unsupported_grant_type" });
});

test("days asked about", () => {
  assert.deepEqual(spanOf(undefined, "2026-12-30"), { p_from: "2026-12-01", p_to: "2026-12-30" });
  assert.throws(() => spanOf("2026-12-20", "2026-12-01"), /after the last day/);
});

/** One tool's answer, through the real protocol. */
async function call(name: string, args: object, read: Read, currency = "usd") {
  const [near, far] = InMemoryTransport.createLinkedPair();
  const server = pulseServer(read, currency);
  await server.connect(far);
  const waiting = new Map<number, (v: { result: { isError?: boolean; content: { text: string }[]; tools?: unknown[] } }) => void>();
  near.onmessage = (m) => waiting.get((m as { id: number }).id)?.(m as never);
  await near.start();
  const send = (id: number, method: string, params: object) =>
    new Promise<{ result: { isError?: boolean; content: { text: string }[] } }>((done) => {
      waiting.set(id, done);
      void near.send({ jsonrpc: "2.0", id, method, params });
    });
  await send(1, "initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "t", version: "1" } });
  const { result } = await send(2, "tools/call", { name, arguments: args });
  await server.close();
  return { error: result.isError === true, text: result.content[0].text };
}

test("money comes out in whole units, rates in percent, and unknown stays unknown", async () => {
  const read: Read = async () => [
    { metric: "mrr", value: 4950, previous: null },
    { metric: "customer_churn_rate", value: 0.0345, previous: 0 },
  ];
  const { metrics } = JSON.parse((await call("get_metrics", {}, read)).text) as { metrics: { metric: string; value: number; previous: number | null }[] };
  assert.deepEqual(metrics.map((m) => [m.metric, m.value, m.previous]), [["mrr", 49.5, null], ["customer_churn_rate", 3.45, 0]]);
  const yen = JSON.parse((await call("get_metrics", {}, read, "jpy")).text) as { metrics: { value: number }[] };
  assert.equal(yen.metrics[0].value, 4950, "yen has no cents");
});

test("a breakdown has the days before, and the customers behind it", async () => {
  const read: Read = async (fn) =>
    fn === "explore_customers"
      ? { total: 201, new_mrr: 9900, rows: [{ customer_id: "cus_1", name: null, email: "a@x.co", day: "2026-12-01", new_mrr: 9900, mrr: 4900, source: "X", visitor: ID }] }
      : [
          { label: "X", known: true, visitors: 10, people: 2, customers: 1, new_mrr: 9900, before_visitors: 5, before_people: 1, before_customers: 0, before_new_mrr: 0 },
          { label: null, known: false, visitors: 0, people: 0, customers: 1, new_mrr: 100, before_visitors: null, before_people: null, before_customers: null, before_new_mrr: null },
        ];
  const { rows } = JSON.parse((await call("get_breakdown", { by: "source" }, read)).text);
  assert.deepEqual(rows, [
    { source: "X", visitors: 10, identified: 2, new_customers: 1, new_mrr: 99, before: { visitors: 5, identified: 1, new_customers: 0, new_mrr: 0 } },
    { source: null, first_visit_not_seen: true, visitors: null, identified: null, new_customers: 1, new_mrr: 1, before: null },
  ]);
  const c = JSON.parse((await call("list_new_customers", {}, read)).text);
  assert.deepEqual([c.new_customers, c.new_mrr, c.more, c.customers[0]], [201, 99, true, { day: "2026-12-01", customer: "a@x.co", email: "a@x.co", new_mrr: 99, mrr_now: 49, source: "X", visitor_id: ID }]);
});

test("pages: shares in percent, time in seconds, and nothing older than what's kept", async () => {
  const asked: string[] = [];
  const read: Read = async (fn) => {
    asked.push(fn);
    return fn === "pages"
      ? { views: 30, before_views: null, visits: 12, visit_views: 30, visit_seconds: "61.5", ended: 10, one_page: 4, total: 201, rows: [{ path: "/pricing", visitors: 5, views: 9, seconds: null, stops: 8, lefts: 2, customers: 1, new_mrr: 4950 }] }
      : { visitors: 5, views: 9, seconds: "12.4", days: [], stops: 8, before: [{ path: null, n: 6 }], after: [{ path: "/signup", n: 2 }], customers: 0, new_mrr: 0, rows: [] };
  };
  const p = JSON.parse((await call("get_pages", {}, read)).text);
  assert.deepEqual([p.pages_per_visit, p.seconds_per_visit, p.left_after_one_page_percent, p.page_views_before, p.more], [2.5, 62, 40, null, true]);
  assert.deepEqual(p.pages, [{ page: "/pricing", visitors: 5, views: 9, seconds_on_page: null, left_here_percent: 25, new_customers: 1, new_mrr: 49.5 }]);
  const one = JSON.parse((await call("get_page", { page: "/pricing" }, read)).text);
  assert.deepEqual([one.seconds_on_page, one.before, one.after], [12, [{ page: null, percent: 75 }], [{ page: "/signup", percent: 25 }]]);
  asked.length = 0;
  const old = await call("get_pages", { from: "2020-01-01", to: "2020-02-01" }, read);
  assert.ok(old.error && /90 days/.test(old.text) && !asked.length);
});

test("links: money in whole units, and nothing older than what's kept", async () => {
  const read: Read = async () => ({ total: 1, rows: [{ to: "g2.com/a", visitors: 4, clicks: 6, customers: 1, new_mrr: 4950 }] });
  const l = JSON.parse((await call("get_links", {}, read)).text);
  assert.deepEqual([l.links, l.more], [[{ link: "g2.com/a", visitors: 4, clicks: 6, new_customers: 1, new_mrr: 49.5 }], false]);
  assert.ok((await call("get_links", { from: "2020-01-01", to: "2020-02-01" }, read)).error);
});

test("a broken read never shows its own words", async (t) => {
  t.mock.method(console, "error", () => {});
  const r = await call("get_feed", {}, async () => {
    throw new Error('relation "secret" does not exist');
  });
  assert.ok(r.error);
  assert.doesNotMatch(r.text, /secret|relation/);
});

test("what a tool says about itself is a plain description, read-only, with no orders to the AI", async () => {
  const [near, far] = InMemoryTransport.createLinkedPair();
  const server = pulseServer(async () => null, "usd");
  await server.connect(far);
  type Tool = { name: string; title?: string; description?: string; inputSchema: { properties?: Record<string, unknown> }; annotations?: Record<string, unknown> };
  const waiting = new Map<number, (v: { result: { tools: Tool[] } }) => void>();
  near.onmessage = (m) => waiting.get((m as { id: number }).id)?.(m as never);
  await near.start();
  const send = (id: number, method: string, params: object) =>
    new Promise<{ result: { tools: Tool[] } }>((done) => {
      waiting.set(id, done);
      void near.send({ jsonrpc: "2.0", id, method, params });
    });
  await send(1, "initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "t", version: "1" } });
  const { tools } = (await send(2, "tools/list", {})).result;
  await server.close();
  assert.equal(tools.length, 14);
  // Matches words that tell the AI what to do, such as "never add" or "call this first".
  const orders = /\b(never|always|must|do not|don't|make sure|first call|call this|use it to|ask again|pass back|you should)\b/i;
  for (const t of tools) {
    assert.ok(t.title && t.description, t.name);
    assert.doesNotMatch(`${t.description} ${JSON.stringify(t.inputSchema)}`, orders, t.name);
    assert.deepEqual([t.annotations?.readOnlyHint, t.annotations?.destructiveHint, t.annotations?.openWorldHint], [true, false, false], t.name);
  }
});
