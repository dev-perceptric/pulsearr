// The Overview's words and numbers (src/components/overviewState.ts), and the formats made for it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bestPeriod, celebrate, foundBy, goalProgress, insight, kpis, league, momentLine, parseMoment, parseOverview, plainLine, shareText, stayed, wholeMoney, type Side } from "../src/components/overviewState.ts";
import { customerTag, type ChannelRow } from "../src/components/visitorState.ts";
import { fmtMoneySigned, fmtPoints, fmtRate, parseMoney } from "../src/lib/format.ts";

const side = (o: Partial<Side> = {}): Side => ({ visitors: 12480, new_mrr: 483600, customers: 62, tracked_mrr: 483600, tracked_customers: 62, ...o });
const row = (label: string, new_mrr: number, visitors: number | null = 10, known = true): ChannelRow => ({ label, known, visitors, people: 0, customers: 0, new_mrr, churned_mrr: 0, mrr: 0 });
const board = (now: Side, before: Side) => parseOverview({ since: "2026-01-01", now, before, series: [], goal: {}, newest: null })!;

test("the four numbers, with what changed", () => {
  const cards = kpis(board(side(), side({ visitors: 10558, new_mrr: 368000, tracked_mrr: 368000, tracked_customers: 46 })), "usd");
  assert.deepEqual(cards.map((k) => [k.label, k.value, k.change, k.tone]), [
    ["Visitors", "12,480", "+18.2%", "green"],
    ["New MRR", "$4,836", "+31.4%", "green"],
    ["Conversion rate", "0.50%", "+0.06 pts", "green"],
    ["New MRR per visitor", "$0.39", "+11.2%", "green"],
  ]);
});

test("a number nobody can know is a dash, never a zero", () => {
  const none = side({ visitors: null, tracked_mrr: null, tracked_customers: null });
  assert.deepEqual(kpis(board(none, none), "usd").map((k) => k.value), ["—", "$4,836", "—", "—"]);
  assert.deepEqual(kpis(board(side(), none), "usd").map((k) => k.change), ["—", "0.0%", "—", "—"]);
  assert.deepEqual(kpis(board(side(), side()), "usd", false).map((k) => k.value), ["12,480", "—", "—", "—"], "before Stripe");
  const nobody = side({ visitors: 0, tracked_mrr: 0, tracked_customers: 0 });
  assert.deepEqual(kpis(board(nobody, nobody), "usd").map((k) => k.value), ["0", "$4,836", "—", "—"]);
});

test("a rate leaves out customers from before the first tracked day", () => {
  const k = kpis(board(side({ visitors: 100, customers: 40, tracked_customers: 2, tracked_mrr: 9900 }), side()), "usd");
  assert.deepEqual([k[2]!.value, k[3]!.value], ["2.00%", "$0.99"]);
});

test("the insight is the named source with the most new MRR", () => {
  const rows = [row("Direct", 300000, 5000), row("Unknown", 900000, 0, false), row("ChatGPT", 130572, 610), row("Google", 90000, 900), row("None", 999999)];
  const i = insight(rows, side())!;
  assert.equal(i.source, "ChatGPT");
  assert.equal(i.text, "ChatGPT sent 610 of your 12,480 visitors and brought 27% of your new MRR.");
  assert.equal(i.short, "ChatGPT brought 27% of your new MRR.");
  assert.equal(insight([row("ChatGPT", 100, null)], side({ visitors: null }))!.text, "ChatGPT brought under 1% of your new MRR.");
  assert.equal(insight([row("ChatGPT", 100, 0)], side())!.text, "ChatGPT brought under 1% of your new MRR.", "someone who came before these days");
  assert.equal(insight([row("Direct", 100)], side()), null);
  assert.equal(insight([row("ChatGPT", 0)], side()), null);
  assert.equal(insight([], side()), null);
});

test("shares stay true once rounded", () => {
  assert.deepEqual([shareText(1, 1), shareText(999, 1000), shareText(1, 1000), shareText(1, 3), shareText(995, 1000)], ["all", "over 99%", "under 1%", "33%", "over 99%"]);
});

test("without a source to name, the plain numbers", () => {
  assert.equal(plainLine(side({ visitors: 1, customers: 1 })), "1 visitor came by. 1 customer started paying.");
  assert.equal(plainLine(side({ customers: 0 })), "12,480 visitors came by. Nobody started paying yet.");
  assert.equal(plainLine(side({ visitors: null, customers: 3 })), "3 customers started paying.");
  assert.equal(plainLine(side({ customers: 0 }), false), "12,480 visitors came by.");
});

test("the league, the best period and the goal", () => {
  assert.deepEqual(league([row("b", 5), row("a", 5), row("c", 9), row("None", 50), row("x", 70, 0, false), row("d", 1), row("e", 0), row("f", 2)]).map((r) => r.label), ["c", "a", "b", "f"]);
  assert.equal(bestPeriod([{ new_mrr: 0 }, { new_mrr: 5 }, { new_mrr: 9 }, { new_mrr: 9 }]), 2);
  assert.equal(bestPeriod([{ new_mrr: 0 }, { new_mrr: 0 }]), -1);
  assert.deepEqual(goalProgress({ target: 600000, new_mrr: 483600 }), { part: 0.806, left: 116400 });
  assert.deepEqual(goalProgress({ target: 100, new_mrr: 250 }), { part: 1, left: 0 });
  assert.equal(goalProgress({ target: null, new_mrr: 250 }), null);
  assert.deepEqual([wholeMoney(600000, "usd"), wholeMoney(4950, "usd"), wholeMoney(4200, "jpy"), wholeMoney(10, "usd")], ["$6,000", "$49.50", "¥4,200", "$0.10"]);
});

test("a broken answer never draws a broken screen", () => {
  for (const v of [null, [], "x", {}, { now: null }]) assert.equal(parseOverview(v), null);
  const o = parseOverview({ now: { visitors: "12", new_mrr: "x" }, series: [{ period: "2026-01-01", new_mrr: "5" }, { period: "soon" }, 4], goal: null, newest: { id: "a", at: "never" } })!;
  assert.deepEqual([o.now.visitors, o.now.new_mrr, o.series, o.goal, o.newest], [12, null, [{ period: "2026-01-01", visitors: null, new_mrr: 5 }], { target: null, new_mrr: 0 }, null]);
  for (const v of [null, {}, { id: "a", kind: "refund", at: "2026-01-01" }]) assert.equal(parseMoment(v), null);
});

test("a new customer, by how they found the site", () => {
  const m = (channel: string | null, source: string | null) => momentLine(parseMoment({ id: "1", kind: "signup", at: "2026-12-12T10:00:00Z", amount: 9900, currency: "usd", name: "Maya Chen", customer_id: "cus_1", channel, source })!);
  assert.equal(m("AI search", "ChatGPT"), "Maya Chen started paying after finding you in a ChatGPT answer.");
  assert.equal(m(null, null), "Maya Chen started paying.");
  assert.deepEqual(
    [["Organic search", "Google"], ["Social", "X"], ["Social", "Social"], ["Paid", "Google"], ["Paid", "Paid"], ["Email", "Newsletter"], ["Affiliate", "sam"], ["Affiliate", "Affiliate"], ["Referral", "blog.co"], ["Campaign", "launch"], ["Campaign", "Campaign"], ["Direct", "Direct"]].map(([c, s]) => foundBy(c!, s!).trim()),
    ["after finding you on Google", "after finding you on X", "after finding you on social media", "after clicking your ad on Google", "after clicking your ad", "after opening your email", "after sam sent them your way", "after an affiliate sent them your way", "after following a link on blog.co", "after coming from launch", "after coming from your campaign", "after coming straight to your site"],
  );
});

test("a canceled customer, with how long they stayed and why", () => {
  const m = (o: object) => momentLine(parseMoment({ id: "1", kind: "cancel", at: "2026-12-12T10:00:00Z", amount: -4900, currency: "usd", email: "leo@x.co", since: "2026-05-02T10:00:00Z", ...o })!);
  assert.equal(m({ feedback: "too_expensive" }), "leo@x.co left after 7 months. The reason given: “Too expensive.”");
  assert.equal(m({ feedback: "too_expensive", comment: " Budget cuts! " }), "leo@x.co left after 7 months. The reason given: “Budget cuts!”");
  assert.equal(m({ feedback: "other", since: null }), "leo@x.co left.");
  assert.equal(parseMoment({ id: "1", kind: "cancel", at: "2026-12-12", amount: -4900 })!.amount, 4900);
  const at = "2026-12-12T10:00:00Z";
  assert.deepEqual(["2026-12-12T09:00:00Z", "2026-12-11T09:00:00Z", "2026-11-13T10:00:00Z", "2026-11-12T10:00:00Z", "2025-01-01T00:00:00Z", "2024-12-01T00:00:00Z"].map((d) => stayed(d, at)), ["less than a day", "1 day", "29 days", "1 month", "23 months", "2 years"]);
});

test("each new customer is celebrated once, and old ones never on a first look", () => {
  const now = Date.parse("2026-12-12T12:00:00Z");
  const [old, fresh, late] = [{ id: "old", at: "2026-12-10T00:00:00Z" }, { id: "fresh", at: "2026-12-12T11:30:00Z" }, { id: "late", at: "2026-12-12T11:59:00+00:00" }];
  const first = celebrate(old, null, now);
  assert.deepEqual(first, { show: null, mark: "2026-12-12T11:00:00.000Z" });
  assert.equal(celebrate(fresh, null, now).show, "fresh");
  const next = celebrate(fresh, first.mark, now);
  assert.equal(next.show, "fresh");
  assert.equal(celebrate(fresh, next.mark, now).show, null);
  assert.equal(celebrate(old, next.mark, now).show, null, "an older one can't come back");
  assert.equal(celebrate(late, next.mark, now).show, "late");
  assert.deepEqual(celebrate(null, next.mark, now), { show: null, mark: next.mark });
  assert.equal(celebrate(null, "broken", now).show, null);
});

test("only someone who paid and stopped is tagged canceled", () => {
  assert.equal(customerTag([]), null);
  assert.equal(customerTag([{ mrr: 0, canceled: false }])!.label, "Customer", "on a trial");
  assert.equal(customerTag([{ mrr: 0, canceled: true }])!.label, "Canceled");
  assert.equal(customerTag([{ mrr: 0, canceled: true }, { mrr: 900, canceled: false }])!.label, "Customer");
});

test("small rates, points, signed money and typed amounts", () => {
  assert.deepEqual([fmtRate(0.004968), fmtRate(0), fmtRate(null), fmtRate(1)], ["0.50%", "0.00%", "—", "100.00%"]);
  assert.deepEqual([fmtPoints(0.0006), fmtPoints(-0.0123), fmtPoints(0.00001), fmtPoints(null)], ["+0.06 pts", "−1.23 pts", "0.00 pts", "—"]);
  assert.deepEqual([fmtMoneySigned(99), fmtMoneySigned(-49.5), fmtMoneySigned(0), fmtMoneySigned(1200, "JPY")], ["+$99", "−$49.50", "$0", "+¥1,200"]);
  assert.deepEqual(["6,000", "$49.50", " 6000 ", "1,234,567", "€50", "6000 USD", "4200.4", "USD 6000", "CA$6000"].map((t) => parseMoney(t)), [600000, 4950, 600000, 123456700, 5000, 600000, 420040, 600000, null]);
  assert.equal(parseMoney("4200", "JPY"), 4200);
  assert.deepEqual(["", "0", "-5", "abc", "1.2.3", "6,00", "5k", "1e9", "99999999999999"].map((t) => parseMoney(t)), Array(9).fill(null));
});
