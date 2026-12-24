// The pure parts behind Customers and Cohorts (docs/m2-plan.md): checked rows, one customer's MRR over time,
// the CSV export, and cohort shares and their average.

import { test } from "node:test";
import assert from "node:assert/strict";
import { customersCsv, mrrPoints, optionFrom, parseCustomers, parseProfile, SORTS, STATUS_FILTERS, subscriptionLine, subscriptionTag, type CustomerRow, type CustomerSubscription } from "../src/components/customerState.ts";
import { averageRetention, parseCohorts, retained } from "../src/lib/cohorts.ts";
import { toCsv } from "../src/lib/csv.ts";

const row: CustomerRow = { source_id: "s1", customer_id: "cus_1", name: "Acme", email: "a@acme.com", since: "2026-01-10", mrr: 4000, status: "active", plans: ["Pro"] };

test("customer rows are checked; a bad one drops out and the totals stay the server's", () => {
  const l = parseCustomers({ total: 3, mrr: "9000", rows: [{ ...row, mrr: "4000" }, { ...row, status: "party" }, { ...row, customer_id: null }, 5] })!;
  assert.deepEqual(l, { total: 3, mrr: 9000, rows: [row] });
  assert.equal(parseCustomers(null), null, "not a member any more");
  assert.equal(parseCustomers([]), null);
});

test("a filter or sort in the address counts only when it's a real one", () => {
  assert.equal(optionFrom("?status=past_due", "status", STATUS_FILTERS), "past_due");
  assert.equal(optionFrom("?status=nope", "status", STATUS_FILTERS), "all");
  assert.equal(optionFrom("", "sort", SORTS), "mrr");
});

test("a profile keeps its good parts; an unknown event or a bad day drops out", () => {
  const e = { id: "ch_1", kind: "payment", at: "2026-01-10T09:00:00Z", amount: 3000, currency: "usd", original_amount: 3000, original_currency: "usd" };
  const p = parseProfile({ ...row, events: [e, { ...e, id: "x", kind: "party" }, { ...e, id: "y", at: "soon" }], days: [{ from: "2026-01-10", to: null, mrr: 4000 }, { from: "2026-02-30", to: null, mrr: 1 }], paid: [{ currency: "usd", amount: "2500" }], subscriptions: [{ id: "sub_1", status: "active", plans: [{ name: "Pro", quantity: 2 }] }] })!;
  assert.deepEqual(p.events, [e]);
  assert.equal(p.days.length, 1);
  assert.deepEqual(p.paid, [{ currency: "usd", amount: 2500 }]);
  assert.deepEqual(p.subscriptions[0]!.plans, [{ name: "Pro", quantity: 2 }]);
  assert.deepEqual([p.visitor, p.source], [null, null], "nobody matched on the website");
  assert.equal(parseProfile(null), null);
});

test("where a subscription stands", () => {
  const s: CustomerSubscription = { id: "sub_1", status: "active", paused: false, start: "2026-01-10T12:00:00Z", trial_end: null, period_end: "2026-04-10T12:00:00Z", cancel_at: null, ended_at: null, plans: [] };
  assert.equal(subscriptionLine(s), "Renews Apr 10, 2026");
  assert.equal(subscriptionLine({ ...s, cancel_at: "2026-04-10T12:00:00Z" }), "Cancels Apr 10, 2026");
  assert.equal(subscriptionLine({ ...s, status: "canceled", ended_at: "2026-03-01T12:00:00Z" }), "Ended Mar 1, 2026");
  assert.equal(subscriptionLine({ ...s, status: "trialing", trial_end: "2026-01-24T12:00:00Z" }), "Trial ends Jan 24, 2026");
  assert.equal(subscriptionLine({ ...s, paused: true }), "Started Jan 10, 2026", "a paused one doesn't renew");
  assert.equal(subscriptionLine({ ...s, period_end: null }), "");
  assert.equal(subscriptionTag({ ...s, paused: true }).label, "Paused");
  assert.equal(subscriptionTag({ ...s, status: "unpaid" }).label, "Past due");
  assert.equal(subscriptionTag({ ...s, status: "incomplete_expired" }).label, "Incomplete");
});

test("MRR over time takes the value at the end of each period, and today's for the one still running", () => {
  const days = [
    { from: "2026-01-10", to: "2026-02-05", mrr: 3000 },
    { from: "2026-02-05", to: "2026-03-20", mrr: 4000 },
    { from: "2026-03-20", to: null, mrr: 0 },
  ];
  assert.deepEqual(mrrPoints(days, "2026-03-19", "month", "USD"), [{ period: "2026-01-01", value: 30 }, { period: "2026-02-01", value: 40 }, { period: "2026-03-01", value: 40 }]);
  assert.equal(mrrPoints(days, "2026-03-20", "month", "USD").at(-1)!.value, 0, "the day it changes counts");
  assert.deepEqual(mrrPoints(days, "2026-01-11", "day", "JPY").map((p) => p.value), [3000, 3000], "yen have no cents");
  assert.deepEqual(mrrPoints([], "2026-01-11", "day", "USD"), []);
});

test("the export: money in full, quotes and commas kept, and a name can't run as a formula", () => {
  const csv = customersCsv([{ ...row, name: 'Smith, "Al" & Co', plans: ["Pro", "Seats"], mrr: 4821350 }, { ...row, name: "=HYPERLINK(1)", email: "+1@x.co", since: null, status: "none", plans: [], mrr: 0 }], "usd");
  assert.equal(
    csv,
    "\ufeffName,Email,Customer ID,Status,Plans,MRR (USD),Customer since\r\n" +
      '"Smith, ""Al"" & Co",a@acme.com,cus_1,Active,"Pro, Seats","$48,213.50","Jan 10, 2026"\r\n' +
      "'=HYPERLINK(1),'+1@x.co,cus_1,No subscription,,$0.00,\r\n",
  );
  assert.equal(toCsv(["a"], [["line\nbreak"], ["\t=1"]]), "\ufeffa\r\n\"line\nbreak\"\r\n'\t=1\r\n");
});

const c = (cohort: string, month: number, customers: number, start_mrr: number, active: number, mrr: number, partial = false) => ({ cohort, month, customers, start_mrr, active, mrr, partial });

test("cohorts come out in order whatever order the rows arrive in", () => {
  const rows = [c("2026-01-01", 0, 4, 4000, 4, 4000), c("2026-01-01", 1, 4, 4000, 3, 4400), c("2026-01-01", 2, 4, 4000, 1, 900, true), c("2026-02-01", 0, 6, 6000, 6, 6000), c("2026-02-01", 1, 6, 6000, 3, 3000, true)];
  const want = parseCohorts(rows);
  assert.deepEqual(want.map((x) => [x.month, x.customers, x.cells.length]), [["2026-01-01", 4, 3], ["2026-02-01", 6, 2]]);
  for (let i = 0; i < 50; i++) assert.deepEqual(parseCohorts([...rows].sort(() => Math.random() - 0.5)), want);
  assert.equal(retained(want[0]!, 1, "customers"), 0.75);
  assert.equal(retained(want[0]!, 1, "mrr"), 1.1, "MRR can grow past 100%");
  assert.equal(retained(want[1]!, 2, "mrr"), null);
  // Weighted by size, and a month still running stays out: month 1 is January's cohort alone.
  assert.deepEqual(averageRetention(want, "customers"), [1, 0.75, null]);
  assert.deepEqual(averageRetention([], "mrr"), []);
  assert.deepEqual(parseCohorts([{ cohort: "nope" }, null]), []);
});
