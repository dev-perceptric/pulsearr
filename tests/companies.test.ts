// Naming the company behind a visitor (src/lib/moltsets.ts, companies.ts): what an answer means, which addresses are
// asked about, what's kept of them, and what happens when MoltSets is slow, busy or refuses.
import "./helpers/serverOnly.ts";
import { json, stubFetch } from "./helpers/serverOnly.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { isCompany, MoltsetsBusy, profilesOf, readCompany, readProfiles } from "../src/lib/moltsets.ts";

Object.assign(process.env, { SUPABASE_URL: "https://db.test", SUPABASE_PUBLISHABLE_KEY: "pk", SUPABASE_SECRET_KEY: "sk", SECRETS_KEY: "x".repeat(44) });
const { forgetPause, nameCompany, networkKey, saidNo } = await import("../src/lib/companies.ts");
const { POST } = await import("../src/app/api/collect/route.ts");

const answer = (companies: unknown, status = "ok") => ({ status, results: { companies } });

test("a company counts when it holds at least half of the network, and isn't an internet provider or a cloud", () => {
  assert.equal(readCompany(answer([{ domain: "Acme.com", percentage: "1.0" }])), "acme.com");
  assert.equal(readCompany(answer([{ domain: "a.com", percentage: "0.2" }, { domain: "https://www.b.com/x", percentage: "0.5" }])), "b.com");
  assert.equal(readCompany(answer([{ domain: "a.com", percentage: "0.49" }])), null);
  assert.equal(readCompany(answer([{ domain: "a.com", percentage: "80" }])), "a.com", "a share written out of 100");
  for (const x of [answer(null, "not_found"), answer([]), answer([{ domain: "nope", percentage: "1.0" }]), answer([{ domain: "a.com" }]), null, "x", {}]) assert.equal(readCompany(x), null);
  for (const d of ["comcast.net", "bt.co.uk", "amazonaws.com", "ec2.amazonaws.com", "t-mobile.com"]) assert.ok(!isCompany(d), d);
  for (const d of ["northwind.io", "free.agency", "skyscanner.net", "bell-labs.com", "orange.design"]) assert.ok(isCompany(d), d);
});

test("profiles keep what's there and drop what isn't one", () => {
  assert.deepEqual(readProfiles({ results: { results: [{ domain: "a.com", name: " A ", industry: "Software", employee_range: "11-20", city: "", country: "US" }, { name: "no domain" }, null] } }), [
    { domain: "a.com", name: "A", industry: "Software", size: "11-20", city: null, country: "US" },
  ]);
  assert.deepEqual(readProfiles({ results: null }), []);
});

test("a company nobody asked about is left out", async () => {
  const f = (async () => json({ status: "ok", results: { results: [{ domain: "a.com" }, { domain: "z.com", name: "Z" }] } })) as unknown as typeof fetch;
  assert.deepEqual((await profilesOf(["a.com"], { key: "k", fetch: f })).map((p) => p.domain), ["a.com"]);
});

test("addresses: one IPv4, the /64 of an IPv6, and never one from inside a network", () => {
  assert.equal(networkKey("8.8.4.4")!.key, "8.8.4.4");
  assert.equal(networkKey("::ffff:8.8.4.4")!.key, "8.8.4.4");
  assert.equal(networkKey("2001:4860:4860::8888")!.key, networkKey("2001:4860:4860:0:1:2:3:4")!.key);
  assert.notEqual(networkKey("2001:4860:4860:1::1")!.key, networkKey("2001:4860:4860:2::1")!.key);
  for (const ip of ["10.0.0.1", "192.168.1.1", "172.20.0.1", "100.64.0.1", "127.0.0.1", "224.0.0.1", "300.1.1.1", "::1", "fe80::1", "fd00::1", "2001:::1", "2001:4860", "unknown", ""]) assert.equal(networkKey(ip), null, ip);
});

const SITE = `pa_${"a".repeat(32)}`;
const VID = "0b9d1b5e-9b58-4c1c-8f0e-1f2a3b4c5d6e";
/** A database that answers take_company from a list, and MoltSets behind it. */
function fake(takes: string[], molt: () => Response | Promise<Response> = () => json(answer([{ domain: "acme.com", percentage: "1.0" }]))) {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const asked: string[] = [];
  return {
    calls,
    asked,
    deps: {
      waitMs: 1,
      retry: { baseMs: 1 },
      db: { rpc: async (fn: string, args: Record<string, unknown>) => (calls.push({ fn, args }), { data: fn === "take_company" ? takes.shift() : null, error: null }) } as never,
      fetch: (async (_u: unknown, i: RequestInit) => (asked.push(String(i.body)), assert.ok(new Headers(i.headers).get("user-agent")), molt())) as typeof fetch,
    },
  };
}
const on = async (fn: () => Promise<void>) => {
  Object.assign(process.env, { COMPANIES: "on", MOLTSETS_API_KEY: "k" });
  forgetPause();
  try {
    await fn();
  } finally {
    delete process.env.COMPANIES;
    delete process.env.MOLTSETS_API_KEY;
  }
};

test("nothing is looked up until both settings are there", async () => {
  const f = fake(["ask"]);
  assert.equal(await nameCompany(SITE, VID, "8.8.4.4", f.deps), "off");
  process.env.MOLTSETS_API_KEY = "k";
  assert.equal(await nameCompany(SITE, VID, "8.8.4.4", f.deps), "off", "the key alone doesn't turn it on");
  delete process.env.MOLTSETS_API_KEY;
  assert.deepEqual([f.calls.length, f.asked.length], [0, 0]);
});

test("a lookup asks once, keeps the company, and never hands the address to the database", () =>
  on(async () => {
    const f = fake(["ask", "known"]);
    assert.equal(await nameCompany(SITE, VID, "8.8.4.4", f.deps), "known");
    assert.deepEqual(f.calls.map((c) => c.fn), ["take_company", "answer_company", "take_company"]);
    assert.equal(f.calls[1]!.args.p_domain, "acme.com");
    assert.match(String(f.calls[1]!.args.p_net), /^[0-9a-f]{64}$/);
    assert.ok(!JSON.stringify(f.calls).includes("8.8.4.4"));
    assert.deepEqual(f.asked, ['{"ip_address":"8.8.4.4"}']);
    const known = fake(["known"]);
    await nameCompany(SITE, VID, "8.8.4.4", known.deps);
    assert.equal(known.asked.length, 0);
    const wait = fake(["wait", "known"]);
    assert.equal(await nameCompany(SITE, VID, "8.8.4.4", wait.deps), "known");
    assert.equal(wait.asked.length, 0);
  }));

test("a hiccup is tried again; when it stays down nothing is kept, so the next page asks again", () =>
  on(async () => {
    let bad = 2;
    const f = fake(["ask", "known"], () => (bad-- > 0 ? json({}, 502) : json(answer(null, "not_found"))));
    assert.equal(await nameCompany(SITE, VID, "8.8.4.4", f.deps), "known");
    assert.equal(f.calls[1]!.args.p_domain, null, "a miss is kept as a miss");
    const down = fake(["ask"], () => json({}, 503));
    await assert.rejects(nameCompany(SITE, VID, "8.8.4.4", down.deps));
    assert.deepEqual(down.calls.map((c) => c.fn), ["take_company"]);
    const strange = fake(["ask", "known"], () => json({ error: { code: "invalid_input" } }, 400));
    await nameCompany(SITE, VID, "8.8.4.4", strange.deps);
    assert.equal(strange.calls[1]!.args.p_domain, null);
  }));

test("when MoltSets says wait, nobody asks until then", () =>
  on(async () => {
    let now = 1_000_000;
    const busy = fake(["ask"], () => json({}, 429, { "retry-after": "120" }));
    assert.equal(await nameCompany(SITE, VID, "8.8.4.4", { ...busy.deps, now: () => now }), "later");
    assert.equal(busy.asked.length, 1);
    const f = fake(["ask", "known"]);
    assert.equal(await nameCompany(SITE, VID, "8.8.4.4", { ...f.deps, now: () => now + 119_000 }), "later");
    assert.equal(f.asked.length, 0);
    now += 121_000;
    assert.equal(await nameCompany(SITE, VID, "8.8.4.4", { ...f.deps, now: () => now }), "known");
    assert.ok(new MoltsetsBusy(5) instanceof Error);
  }));

test("the collect route looks up only when told to, and never for a browser that asked not to be tracked", () =>
  on(async () => {
    const ua = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36";
    let collected = "look";
    const s = stubFetch((u) => json(u.pathname.endsWith("/rpc/collect") ? collected : "known"));
    const body = JSON.stringify({ site: SITE, kind: "pageview", vid: VID, sid: VID, eid: VID, url: "https://acme.com/", ref: "" });
    const post = (h: Record<string, string> = {}) => POST(new Request("https://app.test/api/collect", { method: "POST", headers: { Origin: "https://acme.com", "User-Agent": ua, "X-Forwarded-For": "8.8.4.4", ...h }, body }));
    const takes = async () => (await new Promise((r) => setTimeout(r, 20)), s.calls.filter((c) => c.url.pathname.endsWith("/rpc/take_company")).length);
    try {
      assert.equal((await post()).status, 204);
      assert.equal(await takes(), 1);
      await post({ "Sec-GPC": "1" });
      await post({ DNT: "1" });
      collected = "ok";
      await post();
      assert.equal(await takes(), 1);
      assert.ok(saidNo(new Headers({ dnt: "1" })) && !saidNo(new Headers({ dnt: "0" })));
    } finally {
      s.restore();
    }
  }));
