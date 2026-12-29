// What the tests of the website's reading pages share (tests/privacy.test.ts and tests/terms.test.ts).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const APP = "https://app.pulsearr.com";
const MIGRATIONS = "supabase/migrations";
// The legal pages are formal: no contractions, chatty words or hype, and nothing left unfinished.
const BANNED = ["n’t ", "’re ", "’ll ", "’ve ", "we’d", "it’s", "that’s", "here’s", "the short version", "thanks", "happy to", "glad", "seamless", "robust", "—", "·", "!", "undefined", "[object", "[[", "]]", "todo", "tbd"];

export const read = (path: string) => readFileSync(path, "utf8");

const upTo = (text: string, end: string) => text.slice(0, text.indexOf(end));
/** Every piece of `text` that follows `start`, up to `end`. */
export const between = (text: string, start: string, end: string) =>
  text
    .split(start)
    .slice(1)
    .map((rest) => upTo(rest, end));

/** What a reader sees on a page: no head, styles or tags. */
export const wordsOf = (html: string) =>
  html
    .slice(html.indexOf("<body>"))
    .split("<")
    .map((piece) => piece.slice(piece.indexOf(">") + 1))
    .join(" ")
    .split("\n")
    .join(" ")
    .split(" ")
    .filter(Boolean)
    .join(" ");

/** The newest version of a database function, since a later migration replaces an earlier one. */
export const latest = (name: string) => {
  const start = `create or replace function public.${name}(`;
  const file = readdirSync(MIGRATIONS)
    .toSorted()
    .findLast((f) => read(`${MIGRATIONS}/${f}`).includes(start))!;
  return between(read(`${MIGRATIONS}/${file}`), start, "$fn$;")[0]!;
};

/** Every link goes to a place that exists, the page has one title, and it runs no script. */
export const checkPage = (html: string, emails: readonly string[]) => {
  const home = read("site/index.html");
  const places = (page: string, before: string) => between(page, ' id="', '"').map((id) => `${before}${id}`);
  const real = new Set(["/", "/blog/", "/pricing/", "/privacy/", "/terms/", "/mcp/", `${APP}/`, `${APP}/demo`, ...emails.map((e) => `mailto:${e}`), ...places(html, "#"), ...places(home, "/#")]);
  assert.deepEqual(
    between(html, "<a ", ">")
      .map((tag) => between(tag, 'href="', '"')[0]!)
      .filter((link) => !real.has(link)),
    [],
  );
  assert.ok(!html.includes("<script"));
  assert.equal(between(html, "<h1", ">").length, 1);
};

export const checkLegal = (words: string) => {
  const said = words.toLowerCase();
  assert.deepEqual(
    BANNED.filter((word) => said.includes(word)),
    [],
  );
};
