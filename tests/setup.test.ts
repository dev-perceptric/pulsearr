// What the setup pages decide (src/components/setupState.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { quietScene } from "../src/components/overviewState.ts";
import { goalHeight, goalOver, importRows, looksLikeSite, nextItem, parseEmails, PLACES, plainAmount, setupItems, siteStep, stripeStep, suggestGoals, UNNAMED } from "../src/components/setupState.ts";
import type { Source } from "../src/components/sourceState.ts";
import { nextScript, type Site } from "../src/components/visitorState.ts";

const source = (o: Partial<Source> = {}): Source => ({ id: "s1", kind: "stripe_app", account_id: "acct_1", account_name: "Acme", livemode: true, status: "live", backfill: {}, last_synced_at: null, last_error: null, created_at: "2026-12-01T00:00:00Z", ...o });
const site = (o: Partial<Site> = {}): Site => ({ id: "w1", key: "k", domain: "acme.com", last_event_at: null, limited_at: null, ...o });
const base = { name: UNNAMED, sources: [] as Source[], sites: [] as Site[], goal: null, currency: "usd", members: 1, invites: 0 };
const states = (o: Partial<typeof base> | object) => setupItems({ ...base, ...o }).map((i) => i.state);

test("a new workspace has everything to do, with the goal waiting for Stripe", () => {
  assert.deepEqual(states({}), ["todo", "todo", "todo", "locked", "todo"]);
  assert.equal(nextItem(setupItems(base))!.id, "name");
  assert.equal(nextItem(setupItems(base), "name")!.id, "stripe");
});

test("a full workspace has nothing left", () => {
  const items = setupItems({ ...base, name: "Acme", sources: [source()], sites: [site({ last_event_at: "2026-12-02T00:00:00Z" })], goal: 600000, members: 2, invites: 1 });
  assert.deepEqual(items.map((i) => i.state), ["done", "done", "done", "done", "done"]);
  assert.equal(nextItem(items), null);
  assert.equal(items[3]!.text, "$6,000 new MRR in 30 days");
  assert.equal(items[4]!.text, "2 people, 1 invite");
});

test("an import and a website without a visit are in progress, and open where they stand", () => {
  const items = setupItems({ ...base, sources: [source({ status: "importing", backfill: { customers: { count: 1240, done: true } } })], sites: [site()] });
  assert.equal(items[1]!.state, "busy");
  assert.equal(items[1]!.text, "1,240 customers");
  assert.equal(items[1]!.href, "/setup/stripe?step=import");
  assert.equal(items[2]!.href, "/setup/website?step=visit&site=w1");
  assert.equal(items[3]!.state, "todo");
});

test("a broken account needs a look and comes next; a disconnected one doesn't count", () => {
  const items = setupItems({ ...base, name: "Acme", sources: [source({ status: "error" })] });
  assert.equal(items[1]!.state, "error");
  assert.equal(nextItem(items)!.id, "stripe");
  assert.equal(states({ sources: [source({ status: "disconnected" })] })[1], "todo");
});

test("the Stripe setup follows the account Stripe sent back", () => {
  const live = source();
  const busy = source({ id: "s2", status: "importing" });
  assert.equal(stripeStep(null, []).at, "start");
  assert.equal(stripeStep("import", []).at, "start");
  assert.equal(stripeStep(null, [live]).at, "start", "a live one leaves room for another");
  assert.deepEqual([stripeStep("import", [live, busy]).at, stripeStep("import", [live, busy]).source?.id], ["import", "s2"]);
  assert.equal(stripeStep(null, [busy]).at, "import");
  assert.equal(stripeStep("import", [live]).at, "done");
  assert.equal(stripeStep("import", [live, source({ id: "s3", status: "error", created_at: "2026-12-05T00:00:00Z" })]).at, "error");
});

test("the import counts what's read and how much is left", () => {
  const { rows, part } = importRows({ customers: { count: 12, done: true }, invoices: { count: 40, done: false } });
  assert.equal(rows.length, 8);
  assert.equal(part, 1 / 8);
  assert.deepEqual(rows.find((r) => r.key === "invoices"), { key: "invoices", label: "Invoices", count: 40, done: false });
  assert.equal(importRows({}).part, 0);
});

test("a website step without its website starts over", () => {
  assert.equal(siteStep("visit", "w1", [site()]).at, "visit");
  assert.equal(siteStep("visit", "gone", [site()]).at, "address");
  assert.equal(siteStep("nonsense", "w1", [site()]).at, "address");
  assert.equal(siteStep("done", "w1", [site()]).site?.domain, "acme.com");
});

test("the Next.js script keeps its braces inside a string and carries the website's key", () => {
  const code = nextScript("https://app.pulsearr.com", "pa_1");
  assert.ok(code.includes('<Script data-site="pa_1" src="https://app.pulsearr.com/js/pulse.js" />'));
  assert.match(code, /<Script id="pulsearr">\n {2}\{`window\.pulsearr=.*`\}\n<\/Script>/);
  assert.ok(PLACES.some((p) => p.value === "next"));
});

test("website addresses are told apart from words", () => {
  for (const s of ["acme.com", " https://www.Acme.co.uk/pricing?x=1 ", "shop.acme.io:3000"]) assert.ok(looksLikeSite(s), s);
  for (const s of ["", "acme", "acme.", "http://", "a b.com", "1.2"]) assert.ok(!looksLikeSite(s), s);
});

test("suggested goals are easy numbers above the last 30 days", () => {
  assert.deepEqual(suggestGoals(471400, "usd"), [600000, 750000, 950000]);
  assert.deepEqual(suggestGoals(0, "usd"), [50000, 100000, 500000]);
  assert.deepEqual(suggestGoals(0, "jpy"), [500, 1000, 5000]);
  for (const n of [1, 90, 100, 999, 1234, 99999, 123456789]) {
    const [a, b, c] = suggestGoals(n, "usd") as [number, number, number];
    assert.ok(a > n && b > a && c > b && [a, b, c].every((x) => Number.isInteger(x) && x % 100 === 0), `${n}: ${a} ${b} ${c}`);
  }
  assert.equal(goalOver(600000, 400000), 0.5);
  assert.equal(goalOver(600000, 0), null);
  assert.equal(goalHeight(null, [1, 2, 3]), 0);
  assert.equal(goalHeight(900, [1, 2, 3]), 1);
  assert.equal(plainAmount(600000, "usd"), "6000");
});

test("emails come out of whatever is pasted, once each", () => {
  assert.deepEqual(parseEmails("Maria@Example.com, sam@example.com\nmaria@example.com; Jo Lee <jo@example.com>"), { emails: ["maria@example.com", "sam@example.com", "jo@example.com"], bad: [] });
  assert.deepEqual(parseEmails("a@b.co c@d.co\n\nnot-an-email"), { emails: ["a@b.co", "c@d.co"], bad: ["not-an-email"] });
  assert.deepEqual(parseEmails("  "), { emails: [], bad: [] });
});

test("the Overview says why there's nobody to break down", () => {
  const heard = { last_event_at: "2026-12-02T00:00:00Z" };
  const now = (visitors: number | null, new_mrr = 0) => ({ visitors, new_mrr });
  assert.equal(quietScene([], now(null), false), "site");
  assert.equal(quietScene([{ last_event_at: null }], now(0), false), "waiting");
  assert.equal(quietScene([heard], now(0), false), "quiet");
  assert.equal(quietScene([heard], now(0), true), "search");
  assert.equal(quietScene([heard], now(12), false), null);
  assert.equal(quietScene([heard], now(null), false), "quiet");
  assert.equal(quietScene([heard], now(null, 4900), false), null, "older than the visitors still kept, with money to show");
});
