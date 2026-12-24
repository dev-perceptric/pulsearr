// Explore without a database: what a row says, the totals, sorting, what the address asks for, and the copied table.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DIMS, filtersFromQuery, type Dim } from "../src/components/breakdownState.ts";
import { cellText, changeOf, openView, parseBuyers, parseExplore, parseViews, PRESETS, rowsShown, sortRows, standout, tableText, totalOf, valueOf, viewFromQuery, viewQuery, withTotal } from "../src/components/exploreState.ts";

const row = (label: string | null, n: number[], b: number[] | null, known = true) => ({
  tracked_customers: n[4] ?? n[2], tracked_mrr: n[5] ?? n[3],
  label, known, visitors: n[0], people: n[1], customers: n[2], new_mrr: n[3],
  before_visitors: b?.[0] ?? null, before_people: b?.[1] ?? null, before_customers: b?.[2] ?? null, before_new_mrr: b?.[3] ?? null,
});
const RAW = [
  row("ChatGPT", [600, 60, 12, 120000], [400, 40, 4, 60000]),
  { ...row("X", [2000, 30, 4, 20000], [2000, 30, 8, 40000]), visitors: "2000", new_mrr: "20000" },
  row("Gone", [0, 0, 0, 0], [50, 1, 0, 0]),
  row(null, [0, 0, 4, 60000, 1, 10000], [0, 0, 0, 0], false),
];
const rows = parseExplore("source", RAW);

test("rows add up, and rates leave out customers from before the first visit", () => {
  const total = totalOf(rows);
  assert.deepEqual(total.now, { visitors: 2600, people: 90, customers: 20, new_mrr: 200000, paid: 17, paid_mrr: 150000 });
  assert.deepEqual([total.before!.visitors, total.before!.customers, total.before!.new_mrr], [2450, 12, 100000]);
  assert.deepEqual((["visitors", "people", "customers", "rate", "new_mrr", "per_visitor"] as const).map((c) => cellText(total.now, c, "usd")), ["2,600", "90", "20", "0.65%", "$2,000", "$0.58"]);
  assert.deepEqual((["visitors", "people", "customers", "rate", "new_mrr", "per_visitor"] as const).map((c) => cellText(rows[3]!.now, c, "usd")), ["—", "—", "4", "—", "$600", "—"]);
  assert.equal(cellText(rows[0]!.now, "new_mrr", "jpy"), "¥120,000", "yen has no cents");
  assert.equal(valueOf(rows[2]!.now, "rate"), null, "nobody came, so there's no rate");
});

test("a number that can't be known stays unknown", () => {
  const old = parseExplore("source", [{ ...RAW[0], visitors: null, before_visitors: null, before_people: null, before_customers: null, before_new_mrr: null }, RAW[1]]);
  const total = totalOf(old);
  assert.deepEqual([total.now.visitors, valueOf(total.now, "rate"), total.before], [null, null, null]);
  assert.deepEqual(changeOf(old[0]!, "new_mrr", "usd"), { text: "—", tone: undefined });
  assert.deepEqual([parseExplore("os", null), parseExplore("os", [null, 3])], [[], []]);
  assert.deepEqual(totalOf([]).now, { visitors: 0, people: 0, customers: 0, new_mrr: 0, paid: 0, paid_mrr: 0 });
});

test("changes: percent for amounts, points for a rate, and color only for one you can see", () => {
  const [gpt, x] = rows;
  assert.deepEqual(changeOf(gpt!, "visitors", "usd"), { text: "+50.0%", tone: "green" });
  assert.deepEqual(changeOf(x!, "new_mrr", "usd"), { text: "−50.0%", tone: "red" });
  assert.deepEqual(changeOf(gpt!, "rate", "usd"), { text: "+1.00 pts", tone: "green" });
  assert.deepEqual(changeOf(x!, "visitors", "usd"), { text: "0.0%", tone: undefined });
  const [still] = parseExplore("source", [row("A", [100001, 0, 100, 0], [100000, 0, 100, 0])]);
  assert.equal(changeOf(still!, "rate", "usd").tone, undefined);
});

test("sorting puts the unknown last either way and keeps equals in order; rows only from before wait for Compare", () => {
  const names = (up: boolean) => sortRows(rows, "per_visitor", up).map((r) => r.label);
  assert.deepEqual(names(false), ["ChatGPT", "X", "Gone", "No visit seen"]);
  assert.deepEqual(names(true), ["X", "ChatGPT", "Gone", "No visit seen"]);
  assert.deepEqual(rowsShown(rows, false).map((r) => r.label), ["ChatGPT", "X", "No visit seen"]);
  assert.equal(rowsShown(rows, true).length, 4);
});

test("Otto names the best row only when it has enough visitors to mean something", () => {
  assert.equal(standout(rows, totalOf(rows), "usd"), "ChatGPT brought $2.00 of new MRR per visitor. Overall it's $0.58.");
  const few = parseExplore("source", [row("Tiny", [5, 1, 3, 90000], null), RAW[1]]);
  assert.equal(standout(few, totalOf(few), "usd"), null);
});

const view = (q: string) => viewFromQuery(q, filtersFromQuery(q));

test("the split comes from the address, never splits by what's filtered or twice by the same thing", () => {
  assert.deepEqual(view(""), { by: "source", then: "landing", sort: "new_mrr", up: false, compare: false });
  assert.deepEqual(view("by=country&then=device&sort=visitors.up&compare=1"), { by: "country", then: "device", sort: "visitors", up: true, compare: true });
  assert.deepEqual([view("by=email&then=constructor&sort=toString").by, view("then=constructor").then, view("sort=toString").sort], ["source", "landing", "new_mrr"]);
  assert.deepEqual([view("source=X").by, view("source=X").then], ["country", "landing"]);
  const dims = Object.keys(DIMS) as Dim[];
  for (const by of dims) for (const then of dims) for (let mask = 0; mask < 256; mask++) {
    const q = new URLSearchParams({ by, then });
    dims.forEach((d, i) => mask & (1 << i) && q.set(d, "x"));
    const f = filtersFromQuery(q.toString());
    const v = viewFromQuery(q.toString(), f);
    assert.notEqual(v.by, v.then);
    if (Object.keys(f).length <= 6) assert.ok(!(v.by in f) && !(v.then in f), q.toString());
  }
});

test("a saved view keeps the split and the filters, and opens over the days and website already picked", () => {
  const saved = viewQuery("range=90d&site=s1&by=landing&then=source&country=DE&campaign=&other=1");
  assert.equal(saved, "by=landing&then=source&country=DE&campaign=");
  const opened = new URLSearchParams(openView("range=12m&site=s2&by=os&device=Phone&compare=1", saved));
  assert.deepEqual(Object.fromEntries(opened), { range: "12m", site: "s2", by: "landing", then: "source", country: "DE", campaign: "" });
  assert.equal(openView("range=12m", "range=7d&evil=1&by=os"), "range=12m&by=os");
  for (const p of PRESETS) assert.equal(viewQuery(p.query), p.query, p.name);
  assert.deepEqual(parseViews([{ id: "a", name: "A", query: "", created_by: null }, { id: "b" }, null]), [{ id: "a", name: "A", query: "", created_by: null }]);
});

test("the copied table has every row and the total, and an address can't become a formula", () => {
  const odd = parseExplore("campaign", [row("=HYPERLINK(1)\t\nx", [10, 1, 1, 1000], null), row("+1", [1, 0, 0, 0], null)]);
  const lines = tableText("campaign", odd, totalOf(odd), "usd", true).split("\n");
  assert.deepEqual(lines, ["Campaign\tVisitors\tIdentified\tCustomers\tConversion\tNew MRR\tMRR per visitor", "'=HYPERLINK(1) x\t10\t1\t1\t10.00%\t$10\t$1.00", "'+1\t1\t0\t0\t0.00%\t$0\t$0.00", "Total\t11\t1\t1\t9.09%\t$10\t$0.91"]);
  assert.equal(tableText("campaign", odd, totalOf(odd), "usd", false).split("\n")[0], "Campaign\tVisitors\tIdentified", "no money before Stripe is connected");
});

test("the customers behind a row", () => {
  assert.equal(parseBuyers(null), null);
  const b = parseBuyers({ total: "3", new_mrr: "9900", rows: [{ source_id: "s", customer_id: "cus_1", name: null, email: "a@x.co", day: "2026-12-01", new_mrr: 9900, source: "X" }, { source_id: "s", customer_id: "cus_2", name: null, email: null, day: "2026-12-01", new_mrr: 0 }, { customer_id: "x" }] })!;
  assert.deepEqual([b.total, b.new_mrr, b.rows.map((r) => [r.name, r.email])], [3, 9900, [["a@x.co", null], ["cus_2", null]]]);
});

test("with more rows than one read sends, the total still counts everyone", async () => {
  const asked: string[] = [];
  const read = async (by: Dim) => (asked.push(by), parseExplore(by, by === "landing" ? Array.from({ length: 1000 }, (_, i) => row(`/${i}`, [1, 0, 0, 0], null)) : [row("Phone", [1500, 0, 0, 0], null)]));
  const r = await withTotal("landing", read);
  assert.deepEqual([r.rows.length, r.total.now.visitors, asked], [1000, 1500, ["landing", "device"]]);
  await withTotal("device", read);
  assert.equal(asked.length, 3);
});
