// What the screens do between two states: which period is still going, how a feed is sorted into days, and how menus move.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { openPeriod } from "../src/lib/chart.ts";
import { byDay, dayTitle } from "../src/lib/days.ts";
import { fadeOnly, originOf } from "../src/lib/motion.ts";

test("only a period that holds today is still going", () => {
  assert.equal(openPeriod(["2026-12-23", "2026-12-24"], "day", "2026-12-24"), 1);
  assert.equal(openPeriod(["2026-12-22", "2026-12-23"], "day", "2026-12-24"), -1);
  assert.equal(openPeriod(["2026-12-14", "2026-12-21"], "week", "2026-12-24"), 1);
  assert.equal(openPeriod(["2026-11-01", "2026-12-01"], "month", "2026-12-31"), 1, "its last day counts");
  assert.equal(openPeriod(["2026-10-01", "2026-11-01"], "month", "2026-12-01"), -1);
  assert.equal(openPeriod([], "day", "2026-12-24"), -1);
});

test("what happened is sorted into days, in the order it came", () => {
  const now = new Date(2026, 11, 24, 0, 30);
  const at = (d: number, h: number) => ({ at: new Date(2026, 11, d, h).toISOString() });
  assert.equal(dayTitle(at(24, 0).at, now), "Today");
  assert.equal(dayTitle(at(23, 23).at, now), "Yesterday", "an hour ago can be yesterday");
  assert.equal(dayTitle(at(22, 9).at, now), "Tue, Dec 22, 2026");
  const days = byDay([at(24, 0), at(23, 23), at(23, 8), at(21, 5)], now);
  assert.deepEqual(days.map((d) => d.items.length), [1, 2, 1]);
  assert.deepEqual(byDay([], now), []);
});

test("a menu grows from what opened it, also when it had to move over", () => {
  const button = { left: 100, top: 100, width: 40, height: 36 };
  assert.equal(originOf(button, { left: 100, top: 140, width: 200, height: 300 }), "20px 0px");
  assert.equal(originOf(button, { left: 0, top: -204, width: 140, height: 300 }), "120px 300px", "above it, from its foot");
  assert.equal(originOf({ ...button, left: 900 }, { left: 500, top: 140, width: 200, height: 300 }), "200px 0px", "never from outside itself");
});

test("with less motion things fade and nothing moves", () => {
  assert.deepEqual(fadeOnly([{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }]), [{ opacity: 0 }, { opacity: 1 }]);
  assert.deepEqual(fadeOnly([{ transform: "translateX(100%)" }, { transform: "none" }]), [{}, {}]);
});

test("the app's speeds stay under 300ms", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const speeds = [...css.matchAll(/--dur-[\w]+: (\d+)ms/g)].map((m) => Number(m[1]));
  assert.ok(speeds.length >= 4 && speeds.every((s) => s < 300));
  assert.doesNotMatch(css, /transition:\s*all|ease-in[; ]/);
});
