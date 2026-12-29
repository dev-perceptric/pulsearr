// The homepage is built from homepage/ into the one file site/index.html. These check that the saved file is the built one,
// that its sample numbers add up, that every link goes somewhere real, and that the words follow docs/brand.md.

import { test } from "node:test";
import { COMPANIES_OUT } from "../homepage/features.ts";
import { METRICS } from "../src/lib/metrics.ts";
import { SIZES } from "../src/lib/plans.ts";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { homepage } from "../scripts/homepage.mjs";
import { COUNTRIES, DEVICES, GOAL, PAGES, PEOPLE, RANKED, REVENUE, RULES, SOURCES, TOTAL, WEEKS } from "../homepage/sample.ts";
import { aliasOf } from "../src/components/critters.ts";

const APP = "https://app.pulsearr.com";
const BIGGEST_PAGE = 400_000;
const WEEK_COUNT = 13;
const MONTHS = 12;
const WEEKS_IN_A_YEAR = 52;
const PERCENT = 100;
const CENTS = 2;
// The amounts in the counting rules' examples.
const YEAR_PLAN = 1200;
const HALF_OFF = 0.5;
const WEEK_PLAN = 30;
const EUROS = 92;
const RATE = 1.087;

const html = readFileSync("site/index.html", "utf8");
const css = readFileSync("homepage/style.css", "utf8");

const upTo = (text: string, end: string) => text.slice(0, text.indexOf(end));
/** Every piece of `text` that follows `start`, up to `end`. */
const between = (text: string, start: string, end: string) =>
  text
    .split(start)
    .slice(1)
    .map((rest) => upTo(rest, end));
/** `text` with everything from each `start` through its `end` taken out. */
const without = (text: string, start: string, end: string) =>
  text
    .split(start)
    .map((part, i) => (i ? part.slice(part.indexOf(end) + end.length) : part))
    .join(" ");
const attribute = (name: string) => between(html, ` ${name}="`, '"');
const add = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

// Only what a reader sees: no styles, script, drawings or tags.
const words = [
  ["<style", "</style>"],
  ["<script", "</script>"],
  ["<svg", "</svg>"],
  ["<", ">"],
]
  .reduce((text, [start, end]) => without(text, start!, end!), html)
  .split("\n")
  .join(" ")
  .split(" ")
  .filter(Boolean)
  .join(" ");
const says = (text: string) => assert.ok(words.includes(text), text);

test("the saved page is the built page (run npm run homepage after a change)", async () => {
  assert.ok((await homepage()) === html, "site/index.html is out of date");
});

test("the page asks nothing of another server until someone sends the form", () => {
  const inside = ["data:", '"data:', "'data:", "#", '"#', "'#"];
  const loads = [...attribute("src"), ...attribute("srcset"), ...between(css, "url(", ")")];
  assert.deepEqual(
    loads.filter((address) => !inside.some((start) => address.startsWith(start))),
    [],
  );
  assert.deepEqual(
    ["stylesheet", "preconnect", "preload"].filter((kind) => attribute("rel").includes(kind)),
    [],
  );
  const asked = between(html, "fetch(", ",").map((address) => address.slice(1, -1));
  assert.deepEqual(asked, [`${APP}/api/waitlist`]);
  assert.ok(html.length < BIGGEST_PAGE, `${html.length} characters`);
});

test("every link goes somewhere real", () => {
  const ids = new Set(attribute("id"));
  const links = between(html, "<a ", ">").map((tag) => upTo(tag.slice(tag.indexOf('href="') + 'href="'.length), '"'));
  // /demo/... is the app with sample data, so the page behind it has to exist.
  const hasPage = (path: string) => path === "/" || path === "/demo" || existsSync(`src/app/(app)/${path.replace("/demo/", "")}/page.tsx`);
  const isReal = (link: string) => ["/blog/", "/privacy/", "/mcp/", "/terms/", "mailto:hello@perceptric.com"].includes(link) || (link.startsWith("#") ? ids.has(link.slice(1)) : link.startsWith(`${APP}/`) && hasPage(link.slice(APP.length)));
  assert.ok(links.includes("#start") && links.includes(`${APP}/demo`));
  assert.deepEqual(
    links.filter((link) => !isReal(link)),
    [],
  );
  assert.deepEqual(
    [...attribute("aria-controls"), ...attribute("aria-labelledby"), ...attribute("aria-describedby")].filter((id) => !ids.has(id)),
    [],
  );
  assert.equal(between(html, "<h1", ">").length, 1);
});

test("sample numbers add up", () => {
  [SOURCES, COUNTRIES, PAGES, DEVICES].forEach((list) => {
    const money = list.map((x) => x.newMrr);
    assert.ok(add(list.map((x) => x.visitors)) <= TOTAL.visitors);
    assert.ok(add(money) <= TOTAL.newMrr);
    assert.deepEqual(
      money,
      money.toSorted((a, b) => b - a),
      "sorted by new MRR",
    );
  });
  assert.equal(add(DEVICES.map((d) => d.visitors)), TOTAL.visitors);
  assert.equal(add(DEVICES.map((d) => d.newMrr)), TOTAL.newMrr);
  assert.ok(add(SOURCES.map((s) => s.customers)) <= TOTAL.customers);
  assert.equal(add(Object.values(WEEKS).flat()), REVENUE.net);
  assert.ok(Object.values(WEEKS).every((week) => week.length === WEEK_COUNT));
});

test("the sentences say what the numbers say", () => {
  const chatgpt = SOURCES.find((s) => s.name === "ChatGPT")!;
  assert.equal(((chatgpt.newMrr / TOTAL.newMrr) * PERCENT).toFixed(), "27");
  says("ChatGPT sent 607 of your 12,545 visitors and brought 27% of your new MRR.");
  assert.equal(((TOTAL.customers / TOTAL.visitors) * PERCENT).toFixed(CENTS), "0.49");
  says("0.49%");
  assert.equal((TOTAL.newMrr / TOTAL.visitors).toFixed(CENTS), "0.37");
  says("$0.37");
  assert.equal(String(GOAL - TOTAL.newMrr), "1311");
  says("$1,311 to go");
  assert.equal(String(REVENUE.mrr * MONTHS), "289224");
  says("$289,224");
  // "the fewest visitors of these five sources and brought in the most new revenue"
  assert.ok(RANKED.every((s) => s === chatgpt || (s.visitors > chatgpt.visitors && s.newMrr < chatgpt.newMrr)));
  says(`Who is ${aliasOf(PEOPLE[0]!.id).name}?`);
  says("Sample data from our demo account");
  // The answers in the MCP section, and the sentences that say which is highest.
  says("ChatGPT did. It brought in $1,289 in new MRR from 607 visitors. Google came second with $1,036, and it needed 3,925 visitors to get there.");
  says("$24,102 , from 298 customers. That's $9,776 more than 13 weeks ago.");
  assert.equal(PAGES[0]!.path, "/compare/acme-vs-spreadsheets");
  assert.ok(html.includes('id="ask"') && html.split("data-ask=").length === html.split('class="answer').length - 1, "an answer for every question");
});

test("the plan cards show the same lines, and Companies says it's coming until it's out", () => {
  // The free plan's own lines come first.
  const cards = between(html, '<ul class="gets">', "</ul>").slice(1);
  assert.equal(cards.length, 2);
  const rows = cards.map((c) => c.split("<li").length - 1);
  assert.equal(rows[0], rows[1], "both cards answer the same questions");
  // Only what Companies adds is crossed out, and only on the first card.
  assert.deepEqual(cards.map((c) => c.split('class="off"').length - 1), [4, 0]);
  assert.ok(html.includes(`data-price="analytics">$${SIZES[0]!.analytics}<`) && html.includes(`data-price="companies">$${SIZES[0]!.companies}<`));
  assert.equal(METRICS.length, 17);
  says("17 subscription metrics");
  // Beside the plan and beside its features.
  assert.equal(html.split('<span class="soon">').length - 1, COMPANIES_OUT ? 0 : 2);
  assert.equal(html.includes("if you turn on Companies"), COMPANIES_OUT);
});

test("prices and counting rules", () => {
  assert.ok(html.includes(`Plans start at $${SIZES[0]!.analytics} a month.`));
  const to = Object.fromEntries(RULES.map((r) => [r.what, r.to]));
  assert.equal(to["Annual plans"], `$${YEAR_PLAN / MONTHS}`);
  assert.equal(to["Coupons"], `$${PERCENT * HALF_OFF}`);
  assert.equal(to["Weekly plans"], `$${(WEEK_PLAN * WEEKS_IN_A_YEAR) / MONTHS}`);
  assert.equal(to["Other currencies"], `$${(EUROS * RATE).toFixed()}`);
});

test("the look: tokens only, no gradients, no uppercase labels, no cut-off text", () => {
  const rules = without(css, "/*", "*/");
  // A raw color used as a value: matches "color: #0943b0;" and leaves "#word { width: 1px }" alone.
  // https://regex101.com/?regex=%3A%5B%5E%3B%7B%7D%5D*%23%5B0-9a-f%5D%7B3%2C8%7D%5Cb&testString=color%3A%20%230943b0%3B%0A%23word%20%7B%20width%3A%201px%20%7D&flags=gi
  assert.doesNotMatch(rules, /:[^;{}]*#[0-9a-f]{3,8}\b/i);
  assert.deepEqual(
    ["gradient(", "uppercase", "text-overflow", "line-clamp"].filter((bad) => rules.includes(bad)),
    [],
  );
});

test("the words: warm, plain and only about what exists", () => {
  const hype = ["delve", "unlock", "leverage", "seamless", "robust", "game-changer", "supercharge", "quietly", "obviously", "simply", "furthermore", "moreover"];
  // The old product is gone from the app, so the page can't offer it.
  const gone = ["recovered", "cancel flow", "dunning", "slack", "sso "];
  const slips = ["·", "!!", "undefined", "nan ", "[object", "todo"];
  const said = words.toLowerCase();
  assert.deepEqual(
    [...hype, ...gone, ...slips].filter((bad) => said.includes(bad)),
    [],
  );
});
