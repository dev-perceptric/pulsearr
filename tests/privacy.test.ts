// The privacy policy is built from homepage/privacy.ts into site/privacy/index.html. These check that the saved file is the
// built one, that its links work, and that what it says about cookies, times and companies is what the code does.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { privacy } from "../scripts/homepage.mjs";
import { CONTACT, COOKIES } from "../homepage/privacy.ts";
import { STATE_TTL_MS, STATE_COOKIE } from "../src/lib/stripe/oauth.ts";

const APP = "https://app.pulsearr.com";
const MIGRATIONS = "supabase/migrations";
const MINUTE_MS = 60_000;

const read = (path: string) => readFileSync(path, "utf8");
const html = read("site/privacy/index.html");
const home = read("site/index.html");
const script = read("public/js/pulse.js");

const upTo = (text: string, end: string) => text.slice(0, text.indexOf(end));
const between = (text: string, start: string, end: string) =>
  text
    .split(start)
    .slice(1)
    .map((rest) => upTo(rest, end));
const words = html
  .slice(html.indexOf("<body>"))
  .split("<")
  .map((piece) => piece.slice(piece.indexOf(">") + 1))
  .join(" ")
  .split("\n")
  .join(" ")
  .split(" ")
  .filter(Boolean)
  .join(" ");
const says = (text: string) => assert.ok(words.includes(text), text);
/** The newest version of a database function, since a later migration replaces an earlier one. */
const latest = (name: string) => {
  const start = `create or replace function public.${name}(`;
  const file = readdirSync(MIGRATIONS)
    .toSorted()
    .findLast((f) => read(`${MIGRATIONS}/${f}`).includes(start))!;
  return between(read(`${MIGRATIONS}/${file}`), start, "$fn$;")[0]!;
};

test("the saved page is the built page (run npm run homepage after a change)", async () => {
  assert.ok((await privacy()) === html, "site/privacy/index.html is out of date");
});

test("every link goes somewhere real, and the page runs no script", () => {
  const idsOf = (page: string) => new Set(between(page, ' id="', '"'));
  const ids = idsOf(html);
  const homeIds = idsOf(home);
  const known = ["/", "/privacy/", `${APP}/`, `${APP}/demo`, `mailto:${CONTACT}`];
  const real = new Set([...known, ...[...ids].map((id) => `#${id}`), ...[...homeIds].map((id) => `/#${id}`)]);
  assert.deepEqual(
    between(html, "<a ", ">")
      .map((tag) => between(tag, 'href="', '"')[0]!)
      .filter((link) => !real.has(link)),
    [],
  );
  assert.ok(!html.includes("<script"));
  assert.equal(between(html, "<h1", ">").length, 1);
  assert.ok(home.includes('href="/privacy/"'));
});

test("the cookies are the ones the script sets, for as long as it sets them", () => {
  const names = between(script, "var VISITOR = ", ";")[0]!
    .split('"')
    .filter((part) => part.startsWith("pulsearr_"));
  assert.deepEqual(COOKIES.map(([name]) => name).toSorted(), names.toSorted());
  const text = Object.fromEntries(COOKIES);
  assert.ok(script.includes("YEAR = 31536000"));
  assert.ok(script.includes("set(VISITOR, v, YEAR)") && text["pulsearr_visitor_id"]!.includes("one year"));
  assert.ok(script.includes("set(PERSON, id, YEAR)") && text["pulsearr_person"]!.includes("one year"));
  assert.ok(script.includes('set(CONSENT, "1", YEAR)') && text["pulsearr_consent"]!.includes("one year"));
  assert.ok(script.includes('set(VISIT, v.join("|"), 1800)') && text["pulsearr_visit"]!.includes("30 minutes"));
  says(STATE_COOKIE);
  says(`for ${STATE_TTL_MS / MINUTE_MS} minutes`);
});

test("the times are the ones the database enforces", () => {
  const prune = latest("prune_visits");
  assert.ok(prune.includes("interval '90 days'") && prune.includes("interval '13 months'"));
  says("90 days");
  says("13 months after their last visit");
  assert.ok(latest("prune_rate_buckets").includes("interval '1 day'"));
  says("About a day");
});

test("a company or tool that's off stays off the page, and one that's on is named", () => {
  assert.ok(read("src/lib/email.ts").includes("api.resend.com"));
  ["OVHcloud", "Hostinger", "Resend", "Stripe"].forEach(says);
  ["PostHog", "Anthropic", "Google"].forEach((name) => assert.ok(!words.includes(name), name));
});

test("the words are warm and plain", () => {
  const bad = ["delve", "unlock", "leverage", "seamless", "robust", "game-changer", "supercharge", "quietly", "obviously", "simply", "furthermore", "moreover", "—", "·", "!!", "undefined", "[object", "todo"];
  const said = words.toLowerCase();
  assert.deepEqual(
    bad.filter((word) => said.includes(word)),
    [],
  );
});
