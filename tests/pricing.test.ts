// The pricing page is built from homepage/pricing.ts into site/pricing/index.html. These check that the saved file is the built
// one, that its prices are the ones the app charges, and that what it promises is what the app does (docs/plans.md).

import { test } from "node:test";
import assert from "node:assert/strict";
import { pricing } from "../scripts/homepage.mjs";
import { cents, HELLO, SIZES, TRIAL_DAYS } from "../src/lib/plans.ts";
import { between, latest, read, wordsOf } from "./doc.ts";

const html = read("site/pricing/index.html");
const words = wordsOf(html.slice(0, html.indexOf("<script>")));
const says = (text: string) => assert.ok(words.includes(text), text);
const count = (n: number) => n.toLocaleString("en-US");

test("the saved page is the built page (run npm run homepage after a change)", async () => {
  assert.ok((await pricing()) === html, "site/pricing/index.html is out of date");
});

test("the prices are the agreed ones, and a year is 20% off", () => {
  assert.deepEqual(
    SIZES.map((s) => [s.events, s.analytics, s.companies, s.named]),
    [
      [10_000, 9, 29, 500],
      [100_000, 19, 49, 2_000],
      [200_000, 29, 69, 4_000],
      [500_000, 49, 99, 10_000],
      [1_000_000, 69, 149, 20_000],
    ],
  );
  assert.equal(cents({ plan: "companies", events: 10_000, every: "year" }), 23 * 12 * 100);
  says(`$${SIZES[0]!.analytics}`);
  says(`$${SIZES[0]!.companies}`);
  says(`${count(SIZES[0]!.events)} events a month`);
  assert.equal(between(html, "<span", "</span>").filter((s) => SIZES.some((x) => s.endsWith(`>${x.short}`))).length, SIZES.length);
  says("Yearly, 20% off");
  assert.equal(TRIAL_DAYS, 14);
  says("Try it free for 14 days");
  assert.ok(html.includes(`mailto:${HELLO}`));
});

test("the promises are what the app does", () => {
  // Europe starts off, and only a company that was found counts.
  assert.match(read("supabase/migrations/016_plans.sql"), /companies_europe boolean not null default false/);
  says("start switched off for visitors in the EU, the UK and Switzerland");
  says("A company only counts toward your limit when we find one");
  // Past the month's events nothing stops: collect() turns away only a flood, which is far above every plan's month.
  assert.ok(latest("collect").includes("greatest(50000"));
  assert.ok(!latest("collect").includes("return 'over'"));
  says("We keep counting");
});

test("every link goes somewhere real", () => {
  const ids = new Set(between(html, ' id="', '"').map((id) => `#${id}`));
  const home = new Set(between(read("site/index.html"), ' id="', '"').map((id) => `/#${id}`));
  const real = new Set(["/", "/pricing/", "/privacy/", "/terms/", "https://app.pulsearr.com/", "https://app.pulsearr.com/demo", `mailto:${HELLO}`]);
  const links = between(html, "<a ", ">").map((tag) => between(tag, 'href="', '"')[0]!);
  assert.deepEqual(links.filter((l) => !real.has(l) && !ids.has(l) && !home.has(l)), []);
});

test("the text has none of the words we avoid", () => {
  const said = words.toLowerCase();
  assert.deepEqual(["seamless", "robust", "unlock", "leverage", "supercharge", "game-changer", "quietly", "obviously", "simply", "undefined", "·"].filter((w) => said.includes(w)), []);
});
