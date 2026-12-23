// The logo is drawn by scripts/logo.mjs. These check that the saved files are the built ones, and that nothing still draws an older one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { FILES, mark, small } from "../scripts/logo.mjs";
import { MARK, MARK_SMALL } from "../src/components/mark.ts";

const read = (path: string) => readFileSync(path, "utf8");
const PNG_WIDTH_AT = 16;

test("the saved files are the built files (run npm run logo after a change)", () => {
  Object.entries(FILES).forEach(([path, text]) => assert.ok(read(path) === text, `${path} is out of date`));
  assert.deepEqual([MARK, MARK_SMALL], [mark, small]);
});

test("the pictures have the size they're used at", () => {
  const width = (path: string) => readFileSync(path).readUInt32BE(PNG_WIDTH_AT);
  assert.equal(width("src/app/apple-icon.png"), 180);
  assert.equal(width("public/brand/pulsearr-app-icon-1024.png"), 1024);
  assert.equal(width("public/brand/mark-reverse-56.png"), 56);
});

test("the website shows the same mark and icon", () => {
  ["site/index.html", "site/privacy/index.html", "site/terms/index.html"].forEach((page) => {
    const html = read(page);
    assert.ok(html.includes(MARK.d), page);
    assert.ok(html.includes(encodeURIComponent(read("src/app/icon.svg").trim())), page);
  });
});

test("the old heartbeat line is gone", () => {
  const old = ["M4 16H8.7", "M4 15.5"];
  const files = ["src", "homepage", "public/brand"].flatMap((dir) =>
    readdirSync(dir, { recursive: true, encoding: "utf8" })
      .filter((f) => [".ts", ".tsx", ".svg", ".css"].some((end) => f.endsWith(end)))
      .map((f) => `${dir}/${f}`),
  );
  assert.deepEqual(
    files.filter((f) => old.some((line) => read(f).includes(line))),
    [],
  );
});
