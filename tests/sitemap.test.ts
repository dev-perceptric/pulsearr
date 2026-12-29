// site/sitemap.xml lists every page of the website at its canonical address, and robots.txt points to it.
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { between, read } from "./doc.ts";

test("the sitemap has every page, at its canonical address", () => {
  const folders = readdirSync(new URL("../site/", import.meta.url), { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => `site/${f.name}/index.html`);
  const pages = ["site/index.html", ...folders.filter((file) => existsSync(new URL(`../${file}`, import.meta.url)))];
  const canonical = pages.map((file) => between(read(file), '<link rel="canonical" href="', '"')[0]);
  assert.deepEqual(between(read("site/sitemap.xml"), "<loc>", "</loc>").sort(), canonical.sort());
});

test("robots.txt points to the sitemap", () => {
  assert.ok(read("site/robots.txt").includes("Sitemap: https://pulsearr.com/sitemap.xml"));
});
