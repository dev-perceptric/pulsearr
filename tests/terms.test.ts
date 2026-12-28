// The terms are built from homepage/terms.ts into site/terms/index.html. These check that the saved file is the built one, that
// its links work, and that the limits, the free plan and Companies are what the app does.

import { test } from "node:test";
import assert from "node:assert/strict";
import { terms } from "../scripts/homepage.mjs";
import { FREE_EVENTS, TRIAL_DAYS } from "../src/lib/plans.ts";
import { checkLegal, checkPage, latest, read, wordsOf } from "./doc.ts";

const html = read("site/terms/index.html");
const words = wordsOf(html);
const says = (text: string) => assert.ok(words.includes(text), text);

test("the saved page is the built page (run npm run homepage after a change)", async () => {
  assert.ok((await terms()) === html, "site/terms/index.html is out of date");
});

test("every link goes somewhere real, and the page runs no script", () => {
  checkPage(html, ["hello@perceptric.com", "legal@perceptric.com", "privacy@perceptric.com"]);
  ["site/index.html", "site/privacy/index.html"].forEach((page) => assert.ok(read(page).includes('href="/terms/"'), page));
  assert.ok(read("src/components/AuthScreen.tsx").includes("https://pulsearr.com/terms"));
});

test("the limits are the ones the database enforces", () => {
  assert.ok(latest("create_site").includes(">= 20 then raise exception"));
  says("up to twenty (20) websites");
  assert.match(latest("collect"), /greatest\(50000, .* \/ 4\) as a_day/);
  says("up to 50,000 events per day or, if greater, one quarter of the monthly event allowance");
});

test("the free plan, renewals and refunds are what the app and the pricing page say", () => {
  assert.equal(TRIAL_DAYS, 14);
  assert.equal(FREE_EVENTS, 2_500);
  assert.ok(read("src/lib/planServer.ts").includes("p_free: FREE_EVENTS, p_days: TRIAL_DAYS"));
  says("without a payment card and without a time limit, until it has recorded 2,500 events in total");
  says("The Free Plan covers one website and does not include the identification of companies");
  says("also receives 14 days of full access");
  says("we will continue to record them");
  says("If you request a refund within fourteen (14) days after the first payment");
  assert.ok(wordsOf(read("site/pricing/index.html")).includes("refund your first payment in full within 14 days"));
});

test("naming companies is off until it's turned on, and Europe with it", () => {
  const sql = read("supabase/migrations/016_plans.sql");
  assert.match(sql, /companies_on boolean not null default false/);
  assert.match(sql, /companies_europe boolean not null default false/);
  says("disabled until an owner or administrator of your workspace enables it");
  says("does not apply to Visitors located in the European Economic Area, the United Kingdom or Switzerland unless you separately elect");
  assert.ok(read("src/lib/companies.ts").includes('h.get("sec-gpc") === "1" || h.get("dnt") === "1"'));
  says("Global Privacy Control or Do Not Track");
});

test("the sub-processors are on the privacy policy too", () => {
  const privacy = wordsOf(read("site/privacy/index.html"));
  ["OVHcloud", "Amazon Web Services", "GetEmails, LLC, doing business as MoltSets"].forEach((name) => {
    says(name);
    assert.ok(privacy.includes(name), name);
  });
  assert.ok(read("src/lib/email.ts").includes("claritiaUrl()"));
});

test("the page reads as a legal document", () => checkLegal(words));
