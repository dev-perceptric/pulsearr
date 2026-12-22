// What the Visitors, Channels and Website screens make of the database's answers.
import assert from "node:assert/strict";
import { test } from "node:test";
import { channelTotal, parseChannels, parseJourney, parseProfile, parseSites, parseVisitors, podium, siteStatus, snippets, visitorName } from "../src/components/visitorState.ts";

const ID = "3f9a1111-1111-4111-8111-111111111111";
const AT = "2026-12-01T10:00:00.123456+00:00";
const NOW = Date.parse("2026-12-10T00:00:00Z");
const site = (o = {}) => ({ id: ID, key: "pa_x", domain: "acme.com", last_event_at: null, limited_at: null, ...o });

test("a website's status", () => {
  assert.equal(siteStatus(site(), NOW).label, "Waiting for the first visit");
  assert.equal(siteStatus(site({ last_event_at: "2026-12-09T20:00:00Z" }), NOW).label, "Live");
  assert.equal(siteStatus(site({ last_event_at: "2026-12-01T00:00:00Z" }), NOW).label, "No recent visits");
  assert.equal(siteStatus(site({ last_event_at: "2026-12-09T20:00:00Z", limited_at: "2026-12-09T20:00:00Z" }), NOW).label, "Over the daily limit");
  assert.equal(parseSites([site(), { id: 1 }, null]).length, 1);
  assert.deepEqual(parseSites("no"), []);
});

test("visitors: counts arrive as text, broken rows drop out, and everyone has a name", () => {
  const rows = parseVisitors([{ id: ID, person: false, channel: "Direct", source: "Direct", landing: "/", first_seen: AT, last_seen: AT, sessions: "2", pageviews: "7", customers: "0", mrr: "0" }, { id: ID }, 4]);
  assert.equal(rows.length, 1);
  assert.deepEqual([rows[0]!.sessions, rows[0]!.pageviews], [2, 7]);
  assert.equal(rows[0]!.last_seen, AT, "kept to the microsecond, for the next page");
  assert.equal(visitorName(rows[0]!), "Visitor 3f9a");
  assert.equal(visitorName({ id: ID, name: null, email: "a@b.co" }), "a@b.co");
});

test("a profile, and one that's gone", () => {
  assert.equal(parseProfile(null), null);
  const p = parseProfile({ id: ID, person: { user_id: "u1", email: null, name: "Ada", traits: { plan: "pro", bad: { a: 1 } } }, first_seen: AT, sessions: 1, pageviews: 1, browsers: [{ id: ID, last_seen: AT }], customers: [{ customer_id: "cus_1", method: "email", attributed: false, mrr: 4900 }] })!;
  assert.deepEqual(p.person!.traits, [["plan", "pro"]]);
  assert.deepEqual([p.customers[0]!.attributed, p.customers[0]!.mrr, p.source], [false, 4900, "Direct"]);
});

test("a journey mixes visits with Stripe's events and skips kinds it doesn't know", () => {
  const j = parseJourney([
    { id: "f1", at: AT, kind: "signup", amount: "4900", currency: "eur" },
    { id: "e2", at: AT, kind: "goal", name: "trial_started", path: "/", props: { plan: "pro" } },
    { id: "e1", at: AT, kind: "pageview", path: "/pricing", source: "ChatGPT", props: {} },
    { id: "e0", at: AT, kind: "something_new" },
  ]);
  assert.deepEqual(j.map((s) => [s.label, s.text, s.amount]), [["Started paying", "Stripe", 4900], ["Goal", "trial_started", null], ["Page", "/pricing", null]]);
  assert.equal(j[0]!.currency, "eur");
});

test("channels: customers nobody saw arrive are Unknown, a missing campaign is None, and totals add up", () => {
  const rows = parseChannels([{ label: "Launch", known: true, visitors: "3", people: "1", customers: "1", new_mrr: "100", churned_mrr: "0", mrr: "100" }, { label: null, known: true, visitors: "1", mrr: "0" }, { label: null, known: false, visitors: "0", mrr: "50" }]);
  assert.deepEqual(rows.map((r) => r.label), ["Launch", "None", "Unknown"]);
  assert.deepEqual([channelTotal(rows).mrr, channelTotal(rows).visitors], [150, 4]);
  assert.equal(channelTotal(parseChannels([{ label: "A", known: true, visitors: null, mrr: "1" }])).visitors, null, "unknown, never zero");
});

test("the podium takes the three known channels with the most MRR, or nobody", () => {
  const row = (label: string | null, mrr: number, known = true) => ({ label, known, visitors: "1", mrr: String(mrr) });
  const rows = parseChannels([row("Paid", 0), row("Email", 300), row(null, 900), row(null, 800, false), row("Search", 500), row("Social", 100), row("Direct", 200)]);
  assert.deepEqual(podium(rows).map((r) => r.label), ["Search", "Email", "Direct"], "None and Unknown never stand on it");
  assert.deepEqual(podium(parseChannels([row("Email", 300), row("Search", 500), row("Paid", 0)])), [], "two that bring money are no podium");
});

test("the code to copy names this website and this server", () => {
  const [page] = snippets("https://app.pulsearr.com", "pa_abc");
  assert.ok(page!.code.includes('data-site="pa_abc" src="https://app.pulsearr.com/js/pulse.js"'));
});
