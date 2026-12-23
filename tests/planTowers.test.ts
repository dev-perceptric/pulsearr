// The drawing on Settings → Plan (src/components/planTowers.ts): bigger sizes stand taller, and the fill never lies.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fillOf, heightOf } from "../src/components/planTowers.ts";
import { SIZES } from "../src/lib/plans.ts";

test("every size stands taller than the one before", () => {
  const tall = SIZES.map((s) => heightOf(s.events));
  assert.ok(tall[0]! > 20);
  tall.slice(1).forEach((h, i) => assert.ok(h - tall[i]! > 8, `size ${i + 1} is hard to tell apart`));
});

test("the fill is the share used, never under empty or over full", () => {
  assert.equal(fillOf(0, 10_000), 0);
  assert.equal(fillOf(62_400, 100_000), 0.624);
  assert.equal(fillOf(100_000, 100_000), 1);
  assert.equal(fillOf(112_400, 100_000), 1);
});
