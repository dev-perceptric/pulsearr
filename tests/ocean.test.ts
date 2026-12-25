// Otto's sea (src/components/ocean), without a browser: his swim starts and ends on the rock, the reef is drawn the same
// every time, and nothing in it is left without a color.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dice, near } from "../src/components/ocean/reef.ts";
import { swim } from "../src/components/ocean/sea.ts";

test("a swim leaves from the rock and comes back to it", () => {
  assert.deepEqual(swim(-1), { up: 0, stream: 0 });
  assert.deepEqual(swim(7), { up: 0, stream: 0 });
  assert.ok(swim(2.5).up > swim(1).up, "the second stroke takes him higher");
  let last = Infinity;
  for (let k = 3.3; k <= 6.6; k += 0.1) {
    const { up, stream } = swim(k);
    assert.ok(up >= 0 && up <= last, "he only sinks on the way down");
    assert.ok(stream <= 0, "with his arms open");
    last = up;
  }
  assert.equal(last, 0);
});

test("the reef is the same on every visit", () => {
  const [a, b, c] = [dice(11), dice(11), dice(12)];
  const run = (f: () => number) => Array.from({ length: 20 }, f);
  const first = run(a);
  assert.deepEqual(first, run(b));
  assert.notDeepEqual(first, run(c));
  assert.ok(first.every((x) => x >= 0 && x < 1));
});

test("what lives there feels the pointer up close, and not from far away", () => {
  assert.equal(near(null, [0, 0], 100), 0);
  assert.equal(near([0, 0], [0, 0], 100), 1);
  assert.equal(near([0, 200], [0, 0], 100), 0);
});

test("everything drawn in the sea has a style", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const dir = "src/components/ocean";
  const used = new Set(readdirSync(dir).flatMap((f) => readFileSync(`${dir}/${f}`, "utf8").match(/\b(sea|kelp)-(?!depth-\$)[a-z][a-z-]*\b/g) ?? []));
  assert.ok(used.size > 30);
  // Groups that only place what's inside them.
  const plain = new Set(["sea-turtle", "sea-crab"]);
  assert.deepEqual([...used].filter((c) => !css.includes(`.${c}`) && !plain.has(c)), []);
});
