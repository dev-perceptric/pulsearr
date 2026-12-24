// Website visits: where a visit came from, what's kept from an event, the public collect route, and the script itself
// (public/js/pulse.js) run in a small fake browser.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { json, stubFetch } from "./helpers/serverOnly.ts";
import { cleanPath, cleanProps, deviceOf, isBot, languageOf, readEvent, readTime, sameSite, TAGS, touchOf } from "../src/lib/visits.ts";

process.env.SUPABASE_URL = "https://db.example.test";
process.env.SUPABASE_PUBLISHABLE_KEY = "pk_test";
process.env.SUPABASE_SECRET_KEY = "sk_test";
process.env.SECRETS_KEY = "a-test-secret-key-that-is-long-enough-123";
const { POST, OPTIONS } = await import("../src/app/api/collect/route.ts");

const SITE = `pa_${"a".repeat(32)}`;
const V = "11111111-1111-4111-8111-111111111111";
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const from = (landing: string, ref = "") => {
  const t = touchOf(new URL(landing, "https://acme.com"), ref);
  return `${t.channel}/${t.source}`;
};

test("the page that linked here names the channel", () => {
  for (const [ref, want] of [
    ["", "Direct/Direct"],
    ["https://www.google.com", "Organic search/Google"],
    ["https://www.google.co.uk", "Organic search/Google"],
    ["https://gemini.google.com", "AI search/Gemini"],
    ["https://mail.google.com", "Email/Gmail"],
    ["https://chatgpt.com", "AI search/ChatGPT"],
    ["https://www.perplexity.ai", "AI search/Perplexity"],
    ["https://claude.ai", "AI search/Claude"],
    ["https://t.co", "Social/X"],
    ["https://news.ycombinator.com", "Social/Hacker News"],
    ["android-app://com.google.android.googlequicksearchbox", "Organic search/Google"],
    ["https://blog.example.org", "Referral/blog.example.org"],
    ["https://notgoogle.com", "Referral/notgoogle.com"],
    ["https://netflix.com", "Referral/netflix.com"], // ends in x.com
    ["not a url", "Direct/Direct"],
  ]) assert.equal(from("/", ref), want, ref);
});

test("coming back from paying, signing in or our own site isn't a source", () => {
  for (const ref of ["https://checkout.stripe.com", "https://billing.stripe.com", "https://accounts.google.com", "https://acme.com", "https://www.acme.com", "https://app.acme.com"]) assert.equal(from("/welcome", ref), "Direct/Direct", ref);
});

test("campaign tags win over the referrer", () => {
  assert.equal(from("/?utm_source=chatgpt.com"), "AI search/ChatGPT");
  assert.equal(from("/?utm_source=twitter&utm_medium=social", "https://t.co"), "Social/X");
  assert.equal(from("/?utm_source=google&utm_medium=cpc", "https://www.google.com"), "Paid/Google");
  assert.equal(from("/?gclid=abc", "https://www.google.com"), "Paid/Google");
  assert.equal(from("/?fbclid=abc", "https://facebook.com"), "Social/Facebook", "fbclid is on unpaid links too");
  assert.equal(from("/?utm_source=weekly&utm_medium=email"), "Email/weekly");
  assert.equal(from("/?via=jane"), "Affiliate/jane");
  assert.equal(from("/?ref=producthunt"), "Referral/Product Hunt");
  assert.equal(from("/?ref=friendsite"), "Campaign/friendsite");
  assert.equal(from("/?utm_campaign=launch"), "Campaign/launch");
  assert.equal(touchOf(new URL("https://acme.com/pricing/?utm_source=x&utm_campaign=Launch"), null).landing, "/pricing");
  assert.equal(touchOf(new URL("https://acme.com/?utm_source=x&utm_campaign=Launch"), null).campaign, "Launch");
});

test("two addresses of one site, and two sites on one host", () => {
  assert.ok(sameSite("www.acme.com", "app.acme.com"));
  assert.ok(sameSite("a.acme.co.uk", "b.acme.co.uk"));
  assert.ok(!sameSite("acme.co.uk", "other.co.uk"));
  assert.ok(!sameSite("acme.vercel.app", "other.vercel.app"));
  assert.ok(!sameSite("notacme.com", "acme.com"));
});

test("paths keep no emails, tokens or trailing slashes, and real slugs stay", () => {
  assert.equal(cleanPath("/"), "/");
  assert.equal(cleanPath("/pricing/"), "/pricing");
  assert.equal(cleanPath("/u/ada@example.com/edit"), "/u/:email/edit");
  assert.equal(cleanPath("/u/ada%40example.com"), "/u/:email");
  assert.equal(cleanPath("/reset/8f14e45fceea167a5a36dedd4bea2543"), "/reset/:token");
  assert.equal(cleanPath("/p/11111111-1111-4111-8111-111111111111"), "/p/:id");
  assert.equal(cleanPath("/blog/how-we-grew-from-0-to-10k-mrr-in-2026"), "/blog/how-we-grew-from-0-to-10k-mrr-in-2026");
  assert.equal(cleanPath(`/${"a/".repeat(600)}`).length <= 500, true);
});

test("properties: ten at most, plain values, safe names", () => {
  assert.deepEqual(cleanProps({ plan: "pro", seats: 3, paid: true, "Bad Name": 1, nested: { a: 1 }, nul: "a\u0000b" }), { plan: "pro", seats: "3", paid: "true", nul: "ab" });
  assert.equal(Object.keys(cleanProps(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`k${i}`, i])))).length, 10);
  assert.equal(cleanProps({ a: "x".repeat(999) }).a!.length, 255);
});

test("devices and bots", () => {
  assert.deepEqual(deviceOf(UA), { device: "Computer", browser: "Chrome", os: "macOS" });
  assert.deepEqual(deviceOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1"), { device: "Phone", browser: "Safari", os: "iOS" });
  assert.equal(deviceOf(`${UA} Edg/140.0`).browser, "Edge");
  assert.ok(isBot("Mozilla/5.0 (compatible; Googlebot/2.1)"));
  assert.ok(isBot(""));
  assert.ok(!isBot(UA));
  // Bots, in-app browsers, ad networks and sources taken from FounderData.
  for (const ua of ["Mozilla/5.0 (compatible; ChatGPT-User/1.0)", "WhatsApp/2.24", "meta-externalagent/1.1", "okhttp/4.12"]) assert.ok(isBot(ua), ua);
  const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";
  assert.equal(deviceOf(`${phone} Instagram 350.0`).browser, "Instagram");
  assert.equal(deviceOf(`${phone} [FBAN/FBIOS;FBAV/480.0]`).browser, "Facebook");
  assert.ok(!isBot(`${phone} Instagram 350.0`));
  const from = (u: string, ref = "") => ((t) => [t.channel, t.source])(touchOf(new URL(`https://acme.com/${u}`), ref));
  assert.deepEqual([from("?rdt_cid=1"), from("?ScCid=1"), from("?epik=1")], [["Paid", "Reddit"], ["Paid", "Snapchat"], ["Paid", "Pinterest"]]);
  assert.deepEqual([from("", "https://github.com"), from("", "https://mastodon.social")], [["Referral", "GitHub"], ["Social", "Mastodon"]]);
});

const body = (o: Record<string, unknown> = {}) => ({ site: SITE, kind: "pageview", vid: V, sid: V, eid: V, url: "https://acme.com/pricing?token=secret", landing: "https://acme.com/?utm_source=x", ref: "", ...o });

test("an event is checked, and secrets in the address never get through", () => {
  const e = readEvent(body(), "https://www.acme.com", UA)!;
  assert.equal(e.host, "acme.com");
  assert.equal(e.event.path, "/pricing");
  assert.ok(!JSON.stringify(e).includes("secret"));
  assert.equal(readEvent(body({ vid: "nope" }), "https://acme.com", UA), null);
  assert.equal(readEvent(body({ kind: "payment" }), "https://acme.com", UA), null);
  assert.equal(readEvent(body(), null, UA), null, "no website, no event");
  assert.equal(readEvent(body({ kind: "goal" }), "https://acme.com", UA), null, "a goal needs a name");
  assert.equal(readEvent(body({ kind: "identify" }), "https://acme.com", UA), null, "an identify needs a user id");
});

test("identify: an email as the user id is the email too, in lowercase; a broken email is dropped", () => {
  const id = (o: object) => readEvent(body({ kind: "identify", ...o }), "https://acme.com", UA)!.event;
  assert.deepEqual([id({ user_id: "Ada@Example.com" }).user_id, id({ user_id: "Ada@Example.com" }).email], ["ada@example.com", "ada@example.com"]);
  assert.equal(id({ user_id: 42, email: "nope" }).user_id, "42");
  assert.equal(id({ user_id: 42, email: "nope" }).email, undefined);
  assert.equal(id({ user_id: "u1", person: "Ada" }).name, "Ada");
});

const post = (b: unknown, h: Record<string, string> = {}) => POST(new Request("https://app.pulsearr.com/api/collect", { method: "POST", headers: { Origin: "https://acme.com", "User-Agent": UA, "X-Forwarded-For": "203.0.113.9", ...h }, body: typeof b === "string" ? b : JSON.stringify(b) }));

test("the route stores through collect(), hashes the address, and answers with a status only", async () => {
  let answer: unknown = "ok";
  let fail = 0;
  const s = stubFetch((u) => (u.pathname.endsWith("/rpc/collect") ? (fail-- > 0 ? json({ message: "upstream timeout" }, 503) : json(answer)) : json({}, 404)));
  try {
    const ok = await post(body());
    assert.equal(ok.status, 204);
    assert.equal(ok.headers.get("access-control-allow-origin"), "*");
    const sent = JSON.parse(s.calls[0]!.body);
    assert.equal(sent.p_key, SITE);
    assert.equal(sent.p_host, "acme.com");
    assert.match(sent.p_ip_hash, /^[0-9a-f]{64}$/);
    assert.ok(!s.calls[0]!.body.includes("203.0.113.9"));
    answer = "unknown";
    assert.equal((await post(body())).status, 404);
    answer = "busy";
    assert.equal((await post(body())).status, 429);
    answer = "duplicate";
    fail = 2;
    assert.equal((await post(body())).status, 204, "a hiccup is tried again");
    fail = 99;
    assert.equal((await post(body())).status, 503, "the script sends it again");
    const n = s.calls.length;
    assert.equal((await post("{")).status, 400);
    assert.equal((await post("x".repeat(20_000))).status, 413);
    assert.equal((await post(body(), { "User-Agent": "Googlebot/2.1" })).status, 204);
    assert.equal(s.calls.length, n, "nothing reached the database");
    assert.equal(OPTIONS().status, 204);
  } finally {
    s.restore();
  }
});

// ---------- The script ----------

const SCRIPT = readFileSync("public/js/pulse.js", "utf8");
type Sent = Record<string, unknown> & { kind: string; vid: string; sid: string; eid: string; landing: string; ref: string; url: string };

/** Enough of a browser to run the script: cookies with domains, history, clicks and fetch. `jar` carries over pages. */
function browser(href: string, o: { referrer?: string; jar?: Map<string, string>; attrs?: Record<string, string>; queue?: unknown[][]; webdriver?: boolean; status?: number[] } = {}) {
  const loc = new URL(href);
  const jar = o.jar ?? new Map<string, string>();
  const sent: Sent[] = [];
  const domains: string[] = [];
  const on: Record<string, ((e: unknown) => void)[]> = {};
  const listen = (k: string, f: (e: unknown) => void) => void (on[k] ??= []).push(f);
  const timers: (() => void)[] = [];
  // Enough of an element for the note in the corner.
  type El = { tag: string; textContent: string; style: object; children: El[]; onclick?: () => void; setAttribute(): void; appendChild(c: El): void };
  const make = (tag: string): El => ({ tag, textContent: "", style: {}, children: [], setAttribute() {}, appendChild(c) { this.children.push(c); } });
  const page = make("body");
  const clock = { now: 1_000_000 };
  const attrs: Record<string, string> = { "data-site": SITE, ...o.attrs };
  const document = {
    currentScript: { src: "https://app.pulsearr.com/js/pulse.js", getAttribute: (k: string) => attrs[k] ?? null },
    referrer: o.referrer ?? "",
    visibilityState: "visible",
    addEventListener: listen,
    querySelector: () => null,
    createElement: make,
    body: page,
    get cookie() {
      return [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    },
    set cookie(c: string) {
      const [pair, ...rest] = c.split("; ");
      const domain = rest.find((r) => r.startsWith("domain="))?.slice(7);
      if (domain && ["com", "uk", "co.uk"].includes(domain)) return; // browsers refuse a cookie on a public suffix
      if (domain) domains.push(domain);
      const i = pair!.indexOf("=");
      if (rest.includes("max-age=0")) jar.delete(pair!.slice(0, i));
      else jar.set(pair!.slice(0, i), pair!.slice(i + 1));
    },
  };
  const location = { get hostname() { return loc.hostname; }, get origin() { return loc.origin; }, get pathname() { return loc.pathname; }, get search() { return loc.search; }, get protocol() { return loc.protocol; } };
  const history = { pushState: (_: unknown, __: string, to: string) => void (loc.href = new URL(to, loc).href), replaceState: () => {} };
  const status = [...(o.status ?? [])];
  const win: Record<string, unknown> = { crypto, addEventListener: listen, pulsearr: o.queue ? { q: o.queue } : undefined };
  const ctx = vm.createContext({
    window: win, document, location, history, navigator: { webdriver: o.webdriver ?? false }, Date: { now: () => clock.now }, URL, URLSearchParams, Uint8Array,
    setTimeout: (f: () => void) => void timers.push(f),
    fetch: (_url: string, init: { body: string }) => {
      sent.push(JSON.parse(init.body));
      const code = status.shift() ?? 204;
      return code === 0 ? Promise.reject(new Error("offline")) : Promise.resolve({ status: code });
    },
  });
  vm.runInContext(SCRIPT, ctx);
  const settle = async () => {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setImmediate(r));
      timers.splice(0).forEach((f) => f());
    }
  };
  /** Time goes by, then the tab is hidden or shown. */
  const wait = (seconds: number) => void (clock.now += seconds * 1000);
  const tab = (state: "hidden" | "visible") => {
    document.visibilityState = state;
    on.visibilitychange?.forEach((f) => f({}));
  };
  return { sent, jar, domains, wait, tab, page, pulsearr: win.pulsearr as ((...a: unknown[]) => void) & { visitorId(): string }, go: (to: string) => history.pushState(null, "", to), fire: (k: string, e: unknown) => on[k]?.forEach((f) => f(e)), settle };
}

test("script: a page view carries the visitor, the visit and where it came from, without private query values", async () => {
  const b = browser("https://www.acme.com/pricing?utm_source=x&token=secret&gclid=g1", { referrer: "https://www.google.com/search?q=private" });
  assert.equal(b.sent.length, 1);
  const e = b.sent[0]!;
  assert.equal(e.kind, "pageview");
  assert.equal(e.landing, "https://www.acme.com/pricing?utm_source=x&gclid=g1");
  assert.equal(e.ref, "https://www.google.com");
  assert.ok(!/secret|private/.test(JSON.stringify(e) + [...b.jar.values()].join()));
  assert.ok(b.domains.every((d) => d === "acme.com"), "shared with app.acme.com");
  assert.equal(b.pulsearr.visitorId(), e.vid);
  assert.ok(readEvent(e, "https://www.acme.com", UA), "the server takes what the script sends");
});

test("script: later pages keep the visitor, the visit and its first source", async () => {
  const one = browser("https://acme.com/?utm_source=x", { referrer: "https://t.co" });
  one.go("/pricing");
  one.go("/pricing");
  await one.settle();
  const two = browser("https://app.acme.com/signup", { referrer: "https://acme.com", jar: one.jar });
  const all = [...one.sent, ...two.sent];
  assert.deepEqual(all.map((e) => new URL(e.url).pathname), ["/", "/pricing", "/signup"]);
  assert.equal(new Set(all.map((e) => e.vid)).size, 1);
  assert.equal(new Set(all.map((e) => e.sid)).size, 1);
  assert.equal(new Set(all.map((e) => e.eid)).size, 3);
  assert.ok(all.every((e) => e.landing === "https://acme.com/?utm_source=x"));
});

test("script: a second visit on a page left open isn't credited to the first visit's source", async () => {
  const b = browser("https://acme.com/?gclid=g1", { referrer: "https://www.google.com" });
  b.jar.delete("pulsearr_visit"); // 30 minutes went by
  b.go("/pricing");
  await b.settle();
  assert.equal(b.sent[1]!.vid, b.sent[0]!.vid);
  assert.notEqual(b.sent[1]!.sid, b.sent[0]!.sid);
  assert.equal(b.sent[1]!.ref, "");
  assert.ok(!b.sent[1]!.landing.includes("gclid"));
});

test("script: identify sends once, and someone else on the same browser is a new visitor", async () => {
  const b = browser("https://acme.com/", { referrer: "https://t.co", queue: [["identify", { user_id: "u1", email: "a@b.co", name: "Ada", plan: "pro" }]] });
  const ada = b.sent[1]!;
  assert.equal(ada.kind, "identify");
  assert.deepEqual([ada.user_id, ada.email, ada.person, ada.props], ["u1", "a@b.co", "Ada", { plan: "pro" }]);
  b.pulsearr("identify", { user_id: "u1", email: "a@b.co", name: "Ada", plan: "pro" });
  assert.equal(b.sent.length, 2, "the same identify again sends nothing");
  b.pulsearr("identify", { user_id: "u2" });
  const bo = b.sent[2]!;
  assert.notEqual(bo.vid, ada.vid);
  assert.equal(bo.ref, "", "X didn't bring the second person");
  b.pulsearr("reset");
  assert.ok(!b.jar.has("pulsearr_visitor_id"));
});

test("script: goals from code and from a click", () => {
  const b = browser("https://acme.com/");
  b.pulsearr("goal", "Trial_Started", { plan: "pro" });
  b.fire("click", { target: { closest: () => ({ getAttribute: () => "demo_clicked" }) } });
  b.fire("click", { target: { closest: () => null } });
  assert.deepEqual(b.sent.slice(1).map((e) => e.name), ["trial_started", "demo_clicked"]);
});

test("script: with data-consent=wait nothing is stored or sent until consent, and revoke forgets", () => {
  const b = browser("https://acme.com/?utm_source=x", { attrs: { "data-consent": "wait" } });
  b.pulsearr("identify", { user_id: "u1" });
  assert.equal(b.sent.length, 0);
  assert.equal(b.jar.size, 0);
  assert.equal(b.pulsearr.visitorId(), "");
  assert.equal(b.jar.size, 0);
  b.pulsearr("consent");
  assert.deepEqual(b.sent.map((e) => e.kind), ["pageview", "identify"], "what waited goes out after");
  b.pulsearr("revoke");
  assert.equal(b.jar.size, 0);
  b.pulsearr("goal", "x");
  assert.equal(b.sent.length, 2);
});

test("script: a failed send goes again with the same id, three times at most, and a refusal never does", async () => {
  const flaky = browser("https://acme.com/", { status: [0, 503, 204] });
  await flaky.settle();
  assert.equal(flaky.sent.length, 3);
  assert.equal(new Set(flaky.sent.map((e) => e.eid)).size, 1);
  const down = browser("https://acme.com/", { status: [0, 0, 0, 0, 0] });
  await down.settle();
  assert.equal(down.sent.length, 3);
  const refused = browser("https://acme.com/", { status: [404] });
  await refused.settle();
  assert.equal(refused.sent.length, 1);
});

const times = (b: { sent: Sent[] }) => b.sent.filter((e) => e.kind === "time").map((e) => [e.eid, e.seconds]);

test("script: time on page is sent only when the server asks, and counts only while the page shows", async () => {
  const off = browser("https://acme.com/", { status: [204] });
  await off.settle();
  off.wait(40);
  off.tab("hidden");
  assert.equal(off.sent.length, 1, "not asked, not sent");

  const b = browser("https://acme.com/", { status: [202, 204, 204, 202] });
  await b.settle();
  const first = b.sent[0]!;
  b.wait(12);
  b.tab("hidden");
  b.wait(600); // in the background
  b.tab("visible");
  b.wait(8);
  b.go("/pricing");
  await b.settle();
  assert.deepEqual(times(b), [[first.eid, 12], [first.eid, 20]], "again with the longer time once they left the page");
  const next = b.sent.at(-1)!;
  b.wait(5);
  b.fire("pagehide", {});
  b.tab("hidden");
  assert.deepEqual(times(b).slice(2), [[next.eid, 5]], "leaving fires twice and is told once");
  assert.deepEqual(readTime(b.sent.at(-1), "https://www.acme.com"), { key: SITE, host: "acme.com", time: { vid: first.vid, eid: next.eid, seconds: 5 } }, "the server takes what the script sends");
  assert.deepEqual(Object.keys(b.sent.at(-1)!).toSorted(), ["eid", "kind", "seconds", "site", "vid"], "how long, and nothing about what they did");
});

test("script: a page left before the answer, one kept open for hours, one opened in the background, and a no", async () => {
  const quick = browser("https://acme.com/", { status: [202] });
  quick.wait(2);
  quick.tab("hidden");
  assert.equal(times(quick).length, 0);
  await quick.settle();
  assert.equal(times(quick)[0]![1], 2);

  const long = browser("https://acme.com/", { status: [202] });
  await long.settle();
  long.wait(5 * 3600);
  long.tab("hidden");
  assert.equal(times(long)[0]![1], 1800, "30 minutes at most");

  const no = browser("https://acme.com/", { status: [202] });
  await no.settle();
  no.wait(9);
  no.pulsearr("revoke");
  no.tab("hidden");
  assert.equal(times(no).length, 0, "nothing after they say no");

  // Someone else signs in on the page: the time still goes to whoever opened it.
  const two = browser("https://acme.com/", { status: [202] });
  await two.settle();
  two.pulsearr("identify", { user_id: "u1" });
  two.pulsearr("identify", { user_id: "u2" });
  two.wait(3);
  two.tab("hidden");
  assert.equal(two.sent.at(-1)!.vid, two.sent[0]!.vid);
});

test("the route asks for time only with COLLECT_MORE=on, and keeps it through collect_time()", async () => {
  const s = stubFetch((u) => (u.pathname.includes("/rpc/collect") ? json("ok") : json({}, 404)));
  const time = { site: SITE, kind: "time", vid: V, eid: V, seconds: 42 };
  try {
    assert.equal((await post(body())).status, 204);
    const n = s.calls.length;
    assert.equal((await post(time)).status, 204);
    assert.equal(s.calls.length, n, "off: dropped before the database");
    process.env.COLLECT_MORE = "on";
    assert.equal((await post(body())).status, 202);
    assert.equal((await post(body({ kind: "goal", name: "x" }))).status, 204, "only a page view is asked");
    assert.equal((await post(time)).status, 204);
    const sent = s.calls.at(-1)!;
    assert.ok(sent.url.pathname.endsWith("/rpc/collect_time"));
    assert.deepEqual(JSON.parse(sent.body).p_time, { vid: V, eid: V, seconds: 42 });
    for (const bad of [{ seconds: -1 }, { seconds: 1801 }, { seconds: 1.5 }, { seconds: "9" }, { eid: "x" }]) assert.equal((await post({ ...time, ...bad })).status, 400);
  } finally {
    delete process.env.COLLECT_MORE;
    s.restore();
  }
});

/** A link as a click finds it. */
const link = (href: string) => ({ target: { closest: (q: string) => (q.startsWith("a[") ? new URL(href) : null) } });

test("script: links to other websites are sent only when asked, without what's after the ?", async () => {
  const off = browser("https://www.acme.com/", { status: [204] });
  await off.settle();
  off.fire("click", link("https://g2.com/products/acme"));
  assert.equal(off.sent.length, 1, "not asked, not sent");

  const b = browser("https://www.acme.com/pricing", { status: [202] });
  await b.settle();
  for (const own of ["https://acme.com/docs", "https://app.acme.com/signup", "mailto:a@b.co", "tel:123", "javascript:void(0)"]) b.fire("click", link(own));
  assert.equal(b.sent.length, 1, "the team's own pages, mail and phone links aren't other websites");
  b.fire("click", link("https://notacme.com/"));
  b.fire("click", link("https://www.g2.com/products/acme/?email=a@b.co#x"));
  b.fire("auxclick", { ...link("https://g2.com/middle"), button: 1 });
  b.fire("auxclick", { ...link("https://g2.com/right"), button: 2 });
  b.fire("click", { target: null });
  const sent = b.sent.slice(1);
  assert.deepEqual(sent.map((e) => [e.kind, e.href]), [["link", "https://notacme.com/"], ["link", "https://www.g2.com/products/acme/"], ["link", "https://g2.com/middle"]]);
  assert.equal(sent[1]!.sid, b.sent[0]!.sid, "in the same visit");
  assert.deepEqual(readEvent(sent[1], "https://www.acme.com", UA)!.event.props, { to: "g2.com/products/acme" }, "the server takes what the script sends");
  assert.deepEqual(readEvent(sent[0], "https://www.acme.com", UA)!.event.props, { to: "notacme.com" });
  b.pulsearr("revoke");
  b.fire("click", link("https://g2.com/after"));
  assert.equal(b.sent.length, 4, "nothing after they say no");
});

test("a link is cleaned as our own pages are, and only a web address counts", () => {
  const to = (href: unknown) => readEvent(body({ kind: "link", href, props: { x: "1" } }), "https://acme.com", UA)?.event.props;
  assert.deepEqual(to("https://cal.com/ada@b.co/0b1c2d3e-0000-4000-8000-000000000000?k=1#s"), { to: "cal.com/:email/:id" });
  assert.deepEqual([to("javascript:alert(1)"), to("nope"), to(undefined), to("ftp://a.com/x")], [undefined, undefined, undefined, undefined]);
  assert.ok((to(`https://a.com/${"x-y/".repeat(400)}`)!.to as string).length <= 500);
});

test("the language is the first one asked for, without its region", () => {
  assert.deepEqual(["pt-BR,pt;q=0.9,en;q=0.8", "en", "DE", " fr;q=1", "fil-PH", "*", "", "x", "english", null].map(languageOf), ["pt", "en", "de", "fr", "fil", null, null, null, null, null]);
});

test("script: opened with ?pulsearr=ignore, this browser is left out until it's counted again", async () => {
  const jar = new Map<string, string>();
  browser("https://acme.com/", { jar });
  assert.ok(jar.has("pulsearr_visitor_id"));
  const b = browser("https://acme.com/?pulsearr=ignore", { jar, status: [202] });
  await b.settle();
  assert.deepEqual([b.sent.length, [...jar.keys()]], [0, ["pulsearr_ignore"]], "nothing sent, everything else forgotten");
  assert.equal(b.pulsearr.visitorId(), "");
  const [text, button] = b.page.children[0]!.children;
  assert.deepEqual([text!.textContent, button!.textContent], ["PulseARR leaves out your visits in this browser.", "Count them"]);

  const next = browser("https://app.acme.com/", { jar, queue: [["identify", { user_id: "u1" }]] });
  next.go("/two");
  next.pulsearr("goal", "x");
  next.fire("click", link("https://g2.com/"));
  await next.settle();
  assert.deepEqual([next.sent.length, [...jar.keys()], next.page.children.length], [0, ["pulsearr_ignore"], 0], "on every page, and the note shows once");
  assert.ok(next.domains.every((d) => d === "acme.com"), "on all of the website's subdomains");

  button!.onclick!();
  assert.deepEqual([jar.size, text!.textContent, button!.textContent], [0, "PulseARR counts your visits in this browser.", "Leave them out"]);
  assert.equal(browser("https://acme.com/", { jar }).sent.length, 1);
  browser("https://acme.com/?pulsearr=ignore", { jar });
  assert.equal(browser("https://acme.com/?pulsearr=count", { jar }).sent.length, 1, "the address counts them again too");
  assert.equal(browser("https://acme.com/?pulsearr=nope", { jar }).page.children.length, 0);
});

test("script: being left out works before any consent, and wins over it", () => {
  const jar = new Map<string, string>();
  const attrs = { "data-consent": "wait" };
  browser("https://acme.com/?pulsearr=ignore", { jar, attrs });
  const b = browser("https://acme.com/", { jar, attrs });
  b.pulsearr("consent");
  assert.equal(b.sent.length, 0);
});

test("the route keeps language and links only with COLLECT_MORE=on", async () => {
  const s = stubFetch((u) => (u.pathname.endsWith("/rpc/collect") ? json("ok") : json({}, 404)));
  const german = { "Accept-Language": "de-AT,de;q=0.9" };
  const kept = () => JSON.parse(s.calls.at(-1)!.body).p_event as Record<string, unknown>;
  try {
    await post(body(), german);
    assert.equal(kept().language, undefined);
    const n = s.calls.length;
    assert.equal((await post(body({ kind: "link", href: "https://g2.com" }), german)).status, 204);
    assert.equal(s.calls.length, n, "off: dropped before the database");
    process.env.COLLECT_MORE = "on";
    await post(body(), german);
    assert.equal(kept().language, "de");
    assert.equal((await post(body({ kind: "link", href: "https://g2.com/a" }), german)).status, 204);
    assert.deepEqual([kept().kind, kept().props], ["link", { to: "g2.com/a" }]);
    assert.equal((await post(body({ kind: "link" }))).status, 400);
  } finally {
    delete process.env.COLLECT_MORE;
    s.restore();
  }
});

test("script: silent on localhost, for automated browsers and without a site", () => {
  assert.equal(browser("http://localhost:3000/").sent.length, 0);
  assert.equal(browser("https://acme.com/", { webdriver: true }).sent.length, 0);
  assert.equal(browser("https://acme.com/", { attrs: { "data-site": "" } }).sent.length, 0);
});

test("script and server keep the same campaign tags", () => {
  const list = JSON.parse(SCRIPT.match(/var TAGS = (\[[^\]]+\])/)![1]!);
  assert.deepEqual(list, TAGS);
});
