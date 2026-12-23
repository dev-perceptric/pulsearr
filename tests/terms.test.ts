// The terms are built from homepage/terms.ts into site/terms/index.html. These check that the saved file is the built one, that
// its links work, and that the limits, the free range and "nobody is charged" are what the app does.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { terms } from "../scripts/homepage.mjs";
import { PLANS } from "../homepage/sample.ts";
import { checkPage, checkWords, latest, read, wordsOf } from "./doc.ts";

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
  says("a workspace can have 20 websites");
  assert.ok(latest("collect").includes("s.id::text, 50000, 86400)"));
  says("50,000 events a day");
});

test("nobody is charged, and the free range is the homepage's", () => {
  // The app has no page or address that takes a payment. When it does, "The beta and what it costs" has to change first.
  const routes = readdirSync("src/app", { recursive: true, encoding: "utf8" });
  assert.deepEqual(
    routes.filter((path) => ["billing", "checkout", "subscribe"].some((word) => path.toLowerCase().includes(word))),
    [],
  );
  says("There's no way to pay for it yet");
  assert.equal(PLANS[0]!.range, "Up to $20K MRR");
  says("up to $20K in monthly recurring revenue");
});

test("the words are warm and plain", () => checkWords(words));
