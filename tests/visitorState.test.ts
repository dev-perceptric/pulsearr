// What the Visitors, Channels and Website screens make of the database's answers.
import assert from "node:assert/strict";
import { test } from "node:test";
import { channelTotal, firstAge, qualityTotal, rankQuality, worth, parseChannels, parseJourney, parseProfile, parseQuality, parseSites, parseVisitors, siteStatus, visitorName } from "../src/components/visitorState.ts";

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
  assert.match(visitorName(rows[0]!), /^[A-Z][a-z]+ [A-Z][a-z]+$/, "a made-up name");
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

test("who stays: best first, few customers after, unknown last, and a young channel has no number", () => {
  const age = (old: number, kept: number, earned: number) => ({ "3": { old, kept, start_mrr: old * 1000, mrr: kept * 1000, earned } });
  const rows = parseQuality([
    { label: "Google", known: true, customers: "40", after: age(30, 15, 60000) },
    { label: "One big one", known: true, customers: 1, after: age(1, 1, 900000) },
    { label: "New", known: true, customers: 9, after: {} },
    { label: null, known: false, customers: 90, after: age(90, 80, 9000000) },
    { label: null, known: true, customers: 6, after: age(6, 6, 18000) },
    "nope",
  ]);
  assert.deepEqual(rankQuality(rows, 3).map((r) => r.label), ["None", "Google", "One big one", "New", "Unknown"]);
  assert.equal(worth(rows[0]!.after[3]), 2000);
  assert.equal(worth(rows[2]!.after[3]), null, "not known yet, never zero");
  assert.deepEqual(qualityTotal(rows, 3), { customers: 146, old: 127, kept: 102, start_mrr: 127000, mrr: 102000, earned: 9978000 });
  assert.equal(qualityTotal(rows, 12).old, 0);
  assert.equal(firstAge(rows), 3);
  assert.equal(firstAge(rows.slice(0, 4)), 1, "one place to look at is no comparison yet");
  assert.equal(firstAge([]), 1);
  assert.deepEqual(parseQuality(null), []);
});
