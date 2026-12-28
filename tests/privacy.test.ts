// The privacy policy is built from homepage/privacy.ts into site/privacy/index.html. These check that the saved file is the
// built one, that its links work, and that what it says about cookies, times and companies is what the code does.

import { test } from "node:test";
import assert from "node:assert/strict";
import { privacy } from "../scripts/homepage.mjs";
import { CONTACT, COOKIES } from "../homepage/privacy.ts";
import { STATE_TTL_MS, STATE_COOKIE } from "../src/lib/stripe/oauth.ts";
import { between, checkLegal, checkPage, latest, read, wordsOf } from "./doc.ts";

const MINUTE_MS = 60_000;

const html = read("site/privacy/index.html");
const home = read("site/index.html");
const script = read("public/js/pulse.js");

const words = wordsOf(html);
const says = (text: string) => assert.ok(words.includes(text), text);

test("the saved page is the built page (run npm run homepage after a change)", async () => {
  assert.ok((await privacy()) === html, "site/privacy/index.html is out of date");
});

test("every link goes somewhere real, and the page runs no script", () => {
  checkPage(html, [CONTACT]);
  assert.ok(home.includes('href="/privacy/"'));
});

test("the cookies are the ones the script sets, for as long as it sets them", () => {
  const names = between(script, "var VISITOR = ", ";")[0]!
    .split('"')
    .filter((part) => part.startsWith("pulsearr_"));
  assert.deepEqual(COOKIES.map(([name]) => name).toSorted(), names.toSorted());
  const text = Object.fromEntries(COOKIES.map(([name, , duration]) => [name, duration.toLowerCase()]));
  assert.ok(script.includes("YEAR = 31536000"));
  assert.ok(script.includes("set(VISITOR, v, YEAR)") && text["pulsearr_visitor_id"]!.includes("one year"));
  assert.ok(script.includes("set(PERSON, id, YEAR)") && text["pulsearr_person"]!.includes("one year"));
  assert.ok(script.includes('set(CONSENT, "1", YEAR)') && text["pulsearr_consent"]!.includes("one year"));
  assert.ok(script.includes('set(VISIT, v.join("|"), 1800)') && text["pulsearr_visit"]!.includes("30 minutes"));
  says(STATE_COOKIE);
  says(`expires after ${STATE_TTL_MS / MINUTE_MS} minutes`);
});

test("the page says what the script can send about time and links, that language is kept, and what being left out means", () => {
  assert.ok(script.includes('kind: "time"') && script.includes('event("link"'));
  assert.ok(script.includes('set(IGNORE, yes ? "1" : "", yes ? YEAR : 0)') && COOKIES.some(([name, , duration]) => name === "pulsearr_ignore" && duration.startsWith("One year")));
  says("the address of each link to another website that the Visitor selects");
  says("the preferred language of the browser");
  says("the length of time, in seconds, for which each page was visible");
});

test("the times are the ones the database enforces", () => {
  const prune = latest("prune_visits");
  assert.ok(prune.includes("interval '90 days'") && prune.includes("interval '13 months'"));
  says("90 days");
  says("13 months from the most recent visit");
  assert.ok(latest("prune_rate_buckets").includes("interval '1 day'"));
  says("Approximately one day");
  assert.match(prune, /company_networks x where coalesce\(x\.checked_at, x\.asked_at\) < now\(\) - interval '30 days'/);
  says("used for company identification 30 days");
});

test("the page says what an AI app someone connects can read, and how long a connection lasts", () => {
  assert.ok(latest("mcp_issue").includes("interval '60 days'"));
  says("approximately 60 days after its most recent use");
  assert.ok(latest("mcp_read").includes("- 'company'"));
  says("It does not include the business identified under");
  says("names, email addresses, website activity and subscription amounts");
});

test("a company or tool that's off stays off the page, and one that's on is named", () => {
  assert.ok(read("src/lib/email.ts").includes("claritiaUrl()"));
  ["OVHcloud", "Amazon Web Services", "Stripe", "MoltSets"].forEach(says);
  ["PostHog", "Anthropic", "Google", "Hostinger"].forEach((name) => assert.ok(!words.includes(name), name));
});

test("the page reads as a legal document", () => checkLegal(words));
