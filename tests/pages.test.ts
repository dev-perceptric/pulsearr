// Behavior's numbers as people read them (src/components/pagesState.ts). What's counted is tested against a real
// database in tests/db/visitors.test.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { hasTime, keyNumbers, pageCell, pageCols, parseHours, parseLinks, parseOnNow, parsePage, parsePages, sortFromQuery, sortPages } from "../src/components/pagesState.ts";
import { rangeFromQuery, SHORT_PRESETS } from "../src/lib/ranges.ts";

const row = (o: object = {}) => ({ path: "/", visitors: 4, views: 10, seconds: null, stops: 8, lefts: 2, customers: 0, new_mrr: 0, ...o });
const read = (o: object = {}) => ({ views: 1284, before_views: 1000, visits: 500, visit_views: 1250, visit_seconds: null, ended: 480, one_page: 216, total: 1, rows: [row()], ...o });
const shown = (o: object) => keyNumbers(parsePages(read(o))!).map((k) => `${k.label}: ${k.value}${k.change ? ` ${k.change}` : ""}`);

test("the strip has no time on it until a website has sent some", () => {
  assert.deepEqual(shown({}), ["Page views: 1,284 +28.4%", "Pages per visit: 2.5", "Visits: 500", "Left after one page: 45.0%"]);
  assert.deepEqual(shown({ visit_seconds: "112.4", before_views: null }), ["Page views: 1,284", "Pages per visit: 2.5", "Time per visit: 1m 52s", "Left after one page: 45.0%"]);
  assert.deepEqual(shown({ views: 0, before_views: 0, visits: 0, visit_views: 0, ended: 0, one_page: 0, rows: [] }), ["Page views: 0", "Pages per visit: —", "Visits: 0", "Left after one page: —"]);
  assert.equal(shown({ rows: [row({ seconds: 5 })] })[2], "Time per visit: —", "some pages have a time, no whole visit does yet");
  assert.equal(hasTime(parsePages(read())!), false);
  assert.deepEqual([pageCols(false, false).length, pageCols(true, false).length, pageCols(true, true).length], [3, 4, 5]);
  assert.equal(parsePages(null), null);
});

test("a cell says when it can't be known, and those rows go last both ways", () => {
  const rows = parsePages(read({ rows: [row({ path: "/a", seconds: 90 }), row({ path: "/b", stops: 0, lefts: 0, new_mrr: 4950 }), row({ path: "/c", seconds: "7.6" }), { path: null }] }))!.rows;
  assert.deepEqual(rows.map((r) => [pageCell(r, "seconds", "usd"), pageCell(r, "left", "usd"), pageCell(r, "new_mrr", "usd")]), [["1m 30s", "25.0%", "$0"], ["—", "—", "$50"], ["8s", "25.0%", "$0"]]);
  assert.deepEqual(sortPages(rows, "seconds", false).map((r) => r.path), ["/a", "/c", "/b"]);
  assert.deepEqual(sortPages(rows, "seconds", true).map((r) => r.path), ["/c", "/a", "/b"]);
  assert.deepEqual(sortPages(rows, "visitors", true).map((r) => r.path), ["/a", "/b", "/c"], "equals keep their order");
  assert.deepEqual([sortFromQuery("sort=left.up"), sortFromQuery("sort=nope"), sortFromQuery("")], [{ id: "left", up: true }, { id: "visitors", up: false }, { id: "visitors", up: false }]);
});

test("one page: shares are of everyone who stopped there", () => {
  const p = parsePage({ visitors: 5, views: 9, seconds: "12", stops: 8, days: [{ day: "2026-12-01", views: 9 }, { day: "x" }], before: [{ path: null, n: 6 }, { path: "/a", n: 2 }], after: [{ path: null, n: 4 }], customers: 1, new_mrr: 4900, rows: [{ source_id: "s", customer_id: "cus_1", day: "2026-12-02", new_mrr: 4900, email: "a@x.co" }] })!;
  assert.deepEqual([p.before, p.after, p.days, p.rows[0]!.name], [[{ path: null, share: 0.75 }, { path: "/a", share: 0.25 }], [{ path: null, share: 0.5 }], [{ day: "2026-12-01", views: 9 }], "a@x.co"]);
  assert.equal(parsePage(null), null);
});

test("busiest hours and who's on now", () => {
  const h = parseHours([{ dow: 1, hour: 0, visits: "3" }, { dow: 7, hour: 15, visits: 9 }, { dow: 9, hour: 1, visits: 99 }, { dow: 1, hour: 24, visits: 99 }]);
  assert.deepEqual([h.busiest, h.max, h.grid[0]![0], h.grid[6]![15]], ["Sunday, 3 PM", 9, 3, 9]);
  assert.equal(parseHours([]).busiest, null);
  assert.deepEqual(parseOnNow({ total: 2, paying: 1, rows: [{ id: "a", name: "Ada", mrr: "4900", path: "/" }, {}] }), { total: 2, paying: 1, rows: [{ id: "a", name: "Ada", email: null, user_id: null, mrr: 4900, path: "/" }] });
});

test("links: a row without an address drops out", () => {
  assert.deepEqual(parseLinks({ total: "3", rows: [{ to: "g2.com/a", visitors: "4", clicks: 6, new_mrr: "4900" }, { to: null }] }), { total: 3, rows: [{ to: "g2.com/a", visitors: 4, clicks: 6, new_mrr: 4900 }] });
  assert.equal(parseLinks(null), null);
});

test("7 days is a range, and Behavior stops at 90", () => {
  assert.deepEqual(rangeFromQuery("range=7d", "2026-12-24"), { preset: "7d", from: "2026-12-18", to: "2026-12-24" });
  assert.deepEqual(SHORT_PRESETS.map((p) => p.value), ["7d", "30d", "90d"]);
});
