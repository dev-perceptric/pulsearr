// The Overview's breakdowns: what an address says about a visitor, the picks kept in the web address, and the map.
import assert from "node:assert/strict";
import { test } from "node:test";
import { barOf, dimsOf, filterKey, filtersFromQuery, filterText, parseBreakdown, withFilter } from "../src/components/breakdownState.ts";
import { networkOf } from "../src/lib/network.ts";
import { countryPoint, landDots, ROWS, STEP } from "../src/lib/world.ts";

const files = (iso: string | null, asn: number | null) =>
  ({ country: { get: () => (iso ? { country: { iso_code: iso } } : null) }, asn: { get: () => (asn ? { autonomous_system_number: asn } : null) } }) as unknown as Parameters<typeof networkOf>[1];

test("an address gives a country and whether it's a rented server, and nothing else", async () => {
  assert.deepEqual(await networkOf("203.0.113.9", files("DE", 3320)), { country: "DE", hosting: false });
  assert.deepEqual(await networkOf("2a01:4f8::1", files("DE", 24940)), { country: "DE", hosting: true });
  assert.deepEqual(await networkOf("203.0.113.9", files("ZZ", null)), { country: null, hosting: false });
  assert.deepEqual(await networkOf("unknown", files("DE", 24940)), { country: null, hosting: false });
  assert.deepEqual(await networkOf("203.0.113.9", { country: null, asn: null }), { country: null, hosting: false }, "files missing");
  const broken = { get: () => { throw new Error("bad file"); } };
  assert.deepEqual(await networkOf("203.0.113.9", { country: broken, asn: broken }), { country: null, hosting: false }, "a broken file never loses a visit");
});

test("rows read in words; customers without a visit are never zero visitors", () => {
  const rows = parseBreakdown("country", [
    { label: "DE", known: true, visitors: "12", customers: "2", new_mrr: "9900" },
    { label: null, known: true, visitors: 3, customers: 0, new_mrr: 0 },
    { label: null, known: false, visitors: 0, customers: 1, new_mrr: 4000 },
  ]);
  assert.deepEqual(rows.map((r) => [r.label, r.value, r.visitors, r.new_mrr]), [["Germany", "DE", 12, 9900], ["Unknown", null, 3, 0], ["No visit seen", null, null, 4000]]);
  assert.deepEqual(rows.map((r) => Math.round(barOf(r, rows) * 100)), [100, 0, 40], "bars go by money, like the order of the rows");
  const free = rows.map((r) => ({ ...r, new_mrr: 0 }));
  assert.deepEqual(free.map((r) => barOf(r, free)), [1, 0.25, 0], "and by visitors when nobody brought any");
  assert.equal(parseBreakdown("campaign", [{ label: null, known: true, visitors: 1 }])[0]!.label, "None");
  assert.equal(parseBreakdown("landing", [{ label: "/", known: true, visitors: null }])[0]!.visitors, null, "too old to count");
  assert.deepEqual(parseBreakdown("os", null), []);
});

test("picks live in the address, an empty one meaning without", () => {
  const f = filtersFromQuery("?range=90d&country=DE&campaign=&landing=%2Fpricing&by=source");
  assert.deepEqual(f, { campaign: null, landing: "/pricing", country: "DE" });
  assert.equal(filterText("country", "DE"), "Country: Germany");
  assert.equal(filterText("campaign", null), "Campaign: None");
  assert.equal(filterKey({ country: "DE", device: "Phone" }), filterKey({ device: "Phone", country: "DE" }));
  assert.notEqual(filterKey({ campaign: null }), filterKey({}));
  assert.deepEqual(withFilter(withFilter(f, "country", undefined), "campaign", "launch"), { campaign: "launch", landing: "/pricing" });
  assert.deepEqual(withFilter({}, "country", null), { country: null });
});

test("the map has the land where it belongs", () => {
  const dots = new Set(landDots().map(([c, r]) => `${c}:${r}`));
  assert.ok(dots.size > 2000);
  const land = (code: string) => {
    const [lat, lon] = countryPoint(code)!;
    return dots.has(`${Math.floor((lon + 180) / STEP)}:${Math.floor((80 - lat) / STEP)}`);
  };
  for (const c of ["US", "DE", "BR", "AU", "IN", "ZA", "CN"]) assert.ok(land(c), c);
  assert.ok(!dots.has(`${Math.floor(150 / STEP)}:${Math.floor(50 / STEP)}`), "the Atlantic is sea");
  assert.ok(ROWS > 40);
  assert.equal(countryPoint("XX"), null);
});

test("languages have names, and are offered only once a website has some", () => {
  assert.deepEqual([filterText("language", "de"), filterText("language", "zzz"), filterText("language", null)], ["Language: German", "Language: zzz", "Language: Unknown"]);
  assert.deepEqual([dimsOf(null), dimsOf([]), dimsOf([{ has_languages: false }])].map((d) => d.includes("language")), [false, false, false]);
  assert.ok(dimsOf([{ has_languages: false }, { has_languages: true }]).includes("language"));
});
