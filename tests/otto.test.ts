// Otto's drawing (src/components/otto), without a browser: his arms end where they reach, whatever they're asked, and a
// turned head keeps its face on the ball.
import { test } from "node:test";
import assert from "node:assert/strict";
import { onHead, outline, smooth, spine, thickness } from "../src/components/otto/rig.ts";
import { SCENES } from "../src/components/otto/scenes.ts";
import { reducedMotion, setReducedMotion, spring, stepS } from "../src/lib/hairline/motion.ts";

const near = (a: number, b: number, by = 1e-6) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("an arm starts at the body and ends exactly where it reaches", () => {
  for (const tip of [[90, 2], [-140, -60], [12, 9], [200, -160]] as const)
    for (const s of [{ bend: 1.5, curl: -2.6, amp: 0.1, phase: 0 }, { bend: -3.3, curl: 0.6, amp: 0.2, phase: 4 }, { bend: 0, curl: 0, amp: 0, phase: 0 }]) {
      const line = spine([8, -10], [tip[0], tip[1]], s);
      near(line[0]![0], 8);
      near(line[0]![1], -10);
      near(line.at(-1)![0], tip[0]);
      near(line.at(-1)![1], tip[1]);
    }
});

test("an arm reaching its own root still draws numbers", () => {
  const d = smooth(outline(spine([5, 5], [5, 5], { bend: 6.2, curl: 0, amp: 0, phase: 0 })));
  assert.ok(d.startsWith("M") && !/NaN|Infinity/.test(d), d.slice(0, 60));
});

test("an arm gets thinner from the body to its end, and never to nothing", () => {
  let last = Infinity;
  for (let t = 0; t <= 1.0001; t += 0.1) {
    const w = thickness(Math.min(1, t));
    assert.ok(w < last && w > 2);
    last = w;
  }
});

test("a mark on his head moves with the turn, and goes round the back", () => {
  const front = onHead(0, 0, 0, 0);
  near(front.x, 0);
  near(front.y, -66);
  near(front.z, 1);
  assert.ok(onHead(0, 0, 0.5, 0).x > 20);
  assert.ok(onHead(0, 0.3, 0, 0).y < front.y, "up is negative");
  assert.ok(onHead(1.2, 0, 0.5, 0).z < 0);
});

test("a spring lands on its target, and at once when motion is reduced", () => {
  const s = spring(0, { k: 100, c: 18 });
  s.t = 10;
  for (let i = 0; i < 240; i++) stepS(s, 1 / 60);
  near(s.x, 10, 0.05);
  assert.equal(reducedMotion(), false);
  setReducedMotion(true);
  s.t = -4;
  stepS(s, 1 / 60);
  setReducedMotion(false);
  near(s.x, -4);
});

test("there's a scene for every empty screen and every setup", () => {
  for (const k of ["chart", "people", "channels", "feed", "coins", "waiting", "search", "quiet", "unplugged", "plug", "site", "goal", "team", "hello", "won", "bye"]) assert.ok(k in SCENES, k);
});
