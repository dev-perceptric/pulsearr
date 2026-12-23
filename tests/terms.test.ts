// The terms are built from homepage/terms.ts into site/terms/index.html. These check that the saved file is the built one, that
// its links work, and that the limits and "no fees" are what the app does.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { terms } from "../scripts/homepage.mjs";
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
  assert.ok(latest("collect").includes("s.id::text, 50000, 86400)"));
  says("up to 50,000 events per day");
});

test("nobody is charged during the beta", () => {
  // The app has no page or address that takes a payment. When it does, "Beta Period and Fees" has to change first.
  const routes = readdirSync("src/app", { recursive: true, encoding: "utf8" });
  assert.deepEqual(
    routes.filter((path) => ["billing", "checkout", "subscribe"].some((word) => path.toLowerCase().includes(word))),
    [],
  );
  says("No fees are payable for the Service during the Beta Period");
});

test("the sub-processors are on the privacy policy too", () => {
  const privacy = wordsOf(read("site/privacy/index.html"));
  ["OVHcloud", "Resend"].forEach((name) => {
    says(name);
    assert.ok(privacy.includes(name), name);
  });
  assert.ok(read("src/lib/email.ts").includes("api.resend.com"));
});

test("the page reads as a legal document", () => checkLegal(words));
