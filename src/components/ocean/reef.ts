import { Cam, circ, clamp, facing, hull, open, poly, proj, r2, ringAt, run, type Ring, type Vec2 } from "../../lib/hairline/iso.ts";
import { spring, stepS } from "../../lib/hairline/motion.ts";
import { mk } from "../../lib/hairline/stage.ts";

// What grows and lies on the seabed. The rocks, the sponges and the chest are Hairline solids, seen from the same side as
// everything around Otto; the kelp and the anemones bend like his arms do. Each one is drawn round its own foot, at 0,0.

/** What everything in the water is asked each frame: the time, and where the pointer is, in the sea's units. */
export type Moment = { dt: number; t: number; ptr: Vec2 | null };
export type Living = (m: Moment) => void;

const C = Cam(45, 0.5, 1);
const P = proj(C);
const front = facing(C);

/** The same numbers every time, so the reef a person sees is the one that was drawn and checked. */
export function dice(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export const put = (el: Element, p: Vec2, turn = 0, sx = 1, sy = sx) => el.setAttribute("transform", `translate(${r2(p[0])} ${r2(p[1])})rotate(${r2(turn)})scale(${r2(sx)} ${r2(sy)})`);
const n2 = (p: Vec2) => `${r2(p[0])} ${r2(p[1])}`;
/** How close the pointer is to a point: 1 on it, 0 at `reach` and beyond. */
export const near = (ptr: Vec2 | null, p: Vec2, reach: number) => (ptr ? clamp(1 - Math.hypot(ptr[0] - p[0], ptr[1] - p[1]) / reach, 0, 1) : 0);

/** A flat rock: a round slab a little out of true, its lid lighter than its side, with the layers it was laid down in. */
export function rock(parent: Element, at: Vec2, r: number, tall: number, seed: number) {
  const g = mk("g", { transform: `translate(${n2(at)})` }, parent);
  const roll = dice(seed);
  const [a, b] = [roll() * 6, roll() * 6];
  const ring: Ring = circ(r, 72).map((q, i) => {
    const w = (i / 72) * Math.PI * 2;
    const k = 1 + 0.035 * Math.sin(w * 3 + a) + 0.02 * Math.sin(w * 5 + b);
    return { ...q, u: q.u * k, v: q.v * k };
  });
  const inner = ring.map((q) => ({ ...q, u: q.u * (1 - 8 / r), v: q.v * (1 - 8 / r) }));
  mk("path", { class: "sea-side", d: poly(hull(ringAt(P, ring, 0).concat(ringAt(P, ring, -tall)))) }, g);
  const side = run(ring, front);
  const layers = Array.from({ length: Math.floor(tall / 13) }, (_, i) => {
    const from = Math.floor(roll() * side.length * 0.45);
    return open(ringAt(P, side.slice(from, from + Math.floor(side.length * (0.25 + roll() * 0.3))), -13 * (i + 0.8)));
  });
  mk("path", { class: "sea-crease", d: layers.join("") }, g);
  mk("path", { class: "sea-lid", d: poly(ringAt(P, ring, 0)) }, g);
  mk("path", { class: "sea-crease", d: open(ringAt(P, run(inner, front), 0)) }, g);
  // Small pits, more of them near the edge.
  const pits = Array.from({ length: Math.round(r / 9) }, () => {
    const [w, k] = [roll() * Math.PI * 2, Math.sqrt(0.45 + roll() * 0.4) * r];
    const [x, y] = P(Math.cos(w) * k, Math.sin(w) * k, 0);
    const s = 1.5 + roll() * 3;
    return `M${r2(x - s)} ${r2(y)}a${r2(s)} ${r2(s / 2)} 0 1 0 ${r2(s * 2)} 0a${r2(s)} ${r2(s / 2)} 0 1 0 ${r2(-s * 2)} 0`;
  });
  mk("path", { class: "sea-pit", d: pits.join("") }, g);
}

/** Tube sponges, each taller than the last. They stretch towards the pointer, as Hairline's pillars do. */
export function sponges(parent: Element, at: Vec2, puff: (p: Vec2) => void): Living {
  const g = mk("g", { transform: `translate(${n2(at)})` }, parent);
  // Across, down, how wide and how tall. Back to front.
  const tubes = ([[34, -20, 15, 128], [-6, -14, 14, 96], [58, 0, 13, 92], [18, 6, 15, 74], [-34, 2, 12, 52], [42, 20, 11, 44], [-10, 22, 12, 30]] as const).map(([x, y, r, h]) => {
    const one = mk("g", { transform: `translate(${x} ${y})` }, g);
    const ring = circ(r, 30);
    const lip = circ(r * 0.62, 24);
    return { x, y, h, r, ring, lip, body: mk("path", { class: "sea-side sea-soft" }, one), bands: mk("path", { class: "sea-crease" }, one), lid: mk("path", { class: "sea-lid" }, one), hole: mk("path", { class: "sea-hole" }, one), up: spring(h, { k: 90, c: 11, eps: 0.05 }), last: -1 };
  });
  let wait = 1.4;
  let turn = 0;
  return ({ dt, t, ptr }) => {
    for (const [i, s] of tubes.entries()) {
      const here: Vec2 = [at[0] + s.x, at[1] + s.y - s.h * 0.5];
      s.up.t = s.h * (1 + 0.02 * Math.sin(t * 1.1 + i)) + near(ptr, here, 130) * 30;
      stepS(s.up, dt);
      if (Math.abs(s.up.x - s.last) < 0.05) continue;
      s.last = s.up.x;
      const h = s.up.x;
      s.body.setAttribute("d", poly(hull(ringAt(P, s.ring, h).concat(ringAt(P, s.ring, 0)))));
      s.lid.setAttribute("d", poly(ringAt(P, s.ring, h)));
      s.hole.setAttribute("d", poly(ringAt(P, s.lip, h)));
      const face = run(s.ring, front);
      s.bands.setAttribute("d", [0.22, 0.46, 0.7].map((k) => open(ringAt(P, face.slice(3, -5), h * k))).join(""));
    }
    if ((wait -= dt) <= 0) {
      wait = 1.1 + ((turn * 0.618) % 1) * 1.6;
      const s = tubes[(turn++ * 3) % tubes.length]!;
      puff([at[0] + s.x, at[1] + s.y - s.up.x * 0.87 - 4]);
    }
  };
}

/** Coral that branches: the same short branch, split again and again, thinner each time. */
export function coral(parent: Element, at: Vec2, size: number, seed: number, cls = "") {
  const g = mk("g", { transform: `translate(${n2(at)})scale(${size})`, class: cls }, parent);
  const roll = dice(seed);
  const by: string[] = ["", "", "", "", ""];
  const tips: Vec2[] = [];
  const grow = (p: Vec2, a: number, long: number, deep: number) => {
    const bow = (roll() - 0.5) * 0.7;
    const q: Vec2 = [p[0] + Math.cos(a) * long, p[1] + Math.sin(a) * long];
    const m: Vec2 = [(p[0] + q[0]) / 2 - Math.sin(a) * long * bow * 0.4, (p[1] + q[1]) / 2 + Math.cos(a) * long * bow * 0.4];
    by[deep] += `M${n2(p)}Q${n2(m)} ${n2(q)}`;
    if (deep === 4) return void tips.push(q);
    const n = deep < 2 && roll() > 0.45 ? 3 : 2;
    for (let i = 0; i < n; i++) grow(q, a + (i - (n - 1) / 2) * (0.62 + roll() * 0.3) + (roll() - 0.5) * 0.2, long * (0.72 + roll() * 0.16), deep + 1);
  };
  grow([0, 4], -Math.PI / 2 + (roll() - 0.5) * 0.2, 32, 0);
  // An edge all round first, then the inside over it, so branches join without a seam.
  const wide = [11, 8.6, 6.8, 5.4, 4.4];
  by.forEach((d, i) => mk("path", { class: "sea-coral-edge", d, "stroke-width": wide[i]! + 2.6 }, g));
  by.forEach((d, i) => mk("path", { class: "sea-coral", d, "stroke-width": wide[i]! }, g));
  tips.forEach((p) => mk("circle", { class: "sea-bud", cx: r2(p[0]), cy: r2(p[1]), r: 1.3 }, g));
}

/** A sea fan: ribs from one foot, joined by arcs, leaning with the current. */
export function fan(parent: Element, at: Vec2, size: number, phase: number): Living {
  const g = mk("g", {}, parent);
  const edge = (k: number, a: number): Vec2 => {
    const r = 104 * k * (1 + 0.05 * Math.sin(a * 9)) * (1 - 0.16 * Math.abs(a) ** 2);
    return [Math.sin(a) * r, -Math.cos(a) * r - 12];
  };
  const angles = Array.from({ length: 25 }, (_, i) => -1.12 + (i / 24) * 2.24);
  mk("path", { class: "sea-fan", d: `M0 0Q-6-10 ${n2(edge(0.14, -1.12))}L${angles.map((a) => n2(edge(1, a))).join("L")}L${n2(edge(0.14, 1.12))}Q6-10 0 0Z` }, g);
  const ribs = angles.filter((_, i) => i % 2 === 0).map((a, i) => `M0-8Q${n2(edge(0.5, a * 0.82))} ${n2(edge(i % 2 ? 0.86 : 0.96, a))}`);
  const arcs = [0.36, 0.52, 0.67, 0.81, 0.92].map((k, j) => open(angles.filter((_, i) => (i + j) % 6 !== 0 || j < 2).map((a) => edge(k, a * 0.95))));
  mk("path", { class: "sea-crease", d: [...ribs, ...arcs].join("") }, g);
  const push = spring(0, { k: 40, c: 6 });
  return ({ dt, t, ptr }) => {
    const n = near(ptr, [at[0], at[1] - 60 * size], 150);
    push.t = ptr ? -Math.sign(ptr[0] - at[0]) * n * 12 : 0;
    stepS(push, dt);
    put(g, at, Math.sin(t * 0.8 + phase) * 3 + push.x, size * (1 + 0.02 * Math.sin(t * 1.1 + phase)), size);
  };
}

/** A blade of kelp: a stem that sways more towards its end, with a leaf at every joint that follows a moment later. */
export function kelp(parent: Element, at: Vec2, tall: number, o: { cls: string; leaf: number; phase: number; lean?: number; joints?: number }): Living {
  const g = mk("g", { class: o.cls }, parent);
  const leaves = mk("path", { class: "kelp-leaf" }, g);
  const stem = mk("path", { class: "kelp-stem" }, g);
  const n = o.joints ?? 13;
  const step = tall / n;
  const push = spring(0, { k: 26, c: 5, eps: 0.002 });
  return ({ dt, t, ptr }) => {
    // It bends away from the pointer.
    const close = ptr ? clamp(1 - Math.abs(ptr[0] - at[0]) / 130, 0, 1) * (ptr[1] > at[1] - tall * 1.1 ? 1 : 0) : 0;
    push.t = ptr ? (ptr[0] < at[0] ? 1 : -1) * close * 0.5 : 0;
    stepS(push, dt);
    let p: Vec2 = at;
    let d = "";
    const pts: Vec2[] = [p];
    for (let i = 0; i < n; i++) {
      const k = (i + 1) / n;
      const sway = Math.sin(t * 0.75 + o.phase - i * 0.42) * 0.34 + Math.sin(t * 1.27 + o.phase * 2 - i * 0.7) * 0.12;
      const a = -Math.PI / 2 + (o.lean ?? 0) * k + (sway + push.x) * Math.pow(k, 0.8);
      const q: Vec2 = [p[0] + Math.cos(a) * step, p[1] + Math.sin(a) * step];
      if (i > 0) {
        const s = i % 2 ? 1 : -1;
        const long = o.leaf * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, k * 0.92)));
        const b = a + s * (0.78 - k * 0.32) + Math.sin(t * 1.15 + o.phase - i * 0.55) * 0.2;
        const tip: Vec2 = [q[0] + Math.cos(b) * long, q[1] + Math.sin(b) * long];
        const mid = (w: number): Vec2 => [q[0] + Math.cos(b) * long * 0.45 - Math.sin(b) * long * w, q[1] + Math.sin(b) * long * 0.45 + Math.cos(b) * long * w];
        d += `M${n2(q)}Q${n2(mid(0.27))} ${n2(tip)}Q${n2(mid(-0.21))} ${n2(q)}Z`;
      }
      pts.push(q);
      p = q;
    }
    leaves.setAttribute("d", d);
    let line = `M${n2(pts[0]!)}`;
    for (let i = 1; i < pts.length - 1; i++) line += `Q${n2(pts[i]!)} ${n2([(pts[i]![0] + pts[i + 1]![0]) / 2, (pts[i]![1] + pts[i + 1]![1]) / 2])}`;
    stem.setAttribute("d", line);
  };
}

/** An anemone: soft fingers that wave, and close up when the pointer comes near. */
export function anemone(parent: Element, at: Vec2, size: number, phase: number): Living {
  const g = mk("g", { transform: `translate(${n2(at)})scale(${size})` }, parent);
  const edge = mk("path", { class: "sea-coral-edge", "stroke-width": 9 }, g);
  const inside = mk("path", { class: "sea-coral", "stroke-width": 6.6 }, g);
  mk("path", { class: "sea-side sea-soft", d: "M-22 6C-24-8-20-16-22-18-12-23 12-23 22-18 20-16 24-8 22 6 12 12-12 12-22 6Z" }, g);
  mk("path", { class: "sea-crease", d: "M-12-17C-14-8-13 2-12 7M0-18V9M12-17C14-8 13 2 12 7" }, g);
  const shut = spring(0, { k: 60, c: 9, eps: 0.002 });
  return ({ dt, t, ptr }) => {
    shut.t = near(ptr, [at[0], at[1] - 26 * size], 80) > 0.25 ? 1 : 0;
    stepS(shut, dt);
    let d = "";
    for (let i = 0; i < 11; i++) {
      const k = i / 5 - 1;
      const a = -Math.PI / 2 + k * (0.95 - shut.x * 0.7) + Math.sin(t * 1.3 + phase + i * 0.7) * 0.16;
      const long = (38 - Math.abs(k) * 9 + (i % 2) * 6) * (1 - shut.x * 0.4);
      const b = a + Math.sin(t * 1.3 + phase + i * 0.7 - 1) * 0.5;
      const from: Vec2 = [k * 17, -17];
      const m: Vec2 = [from[0] + Math.cos(a) * long * 0.55, from[1] + Math.sin(a) * long * 0.55];
      d += `M${n2(from)}Q${n2(m)} ${n2([m[0] + Math.cos(b) * long * 0.5, m[1] + Math.sin(b) * long * 0.5])}`;
    }
    edge.setAttribute("d", d);
    inside.setAttribute("d", d);
  };
}

/** A sunken chest. Its lid stands ajar over the coins, and opens when the pointer comes near. */
export function chest(parent: Element, at: Vec2, puff: (p: Vec2) => void): Living {
  const g = mk("g", { transform: `translate(${n2(at)})` }, parent);
  const [a, b, h] = [40, 25, 34];
  const plate = (cls: string, pts: Vec2[], into: Element = g) => mk("path", { class: cls, d: poly(pts) }, into);
  const lid = { inside: mk("path", { class: "sea-hole" }), back: mk("path", { class: "sea-side" }), top: mk("path", { class: "sea-lid" }), bands: mk("path", { class: "sea-crease" }) };
  // Its inside first, then the coins, then the two sides we see, which hide their feet.
  plate("sea-hole", [P(-a, -b, h), P(a, -b, h), P(a, b, h), P(-a, b, h)]);
  const behind = mk("g", {}, g);
  behind.append(lid.back, lid.inside);
  const coins = ([[-22, -6], [0, -10], [22, -8], [-10, 4], [12, 5], [30, 6], [-28, 10], [2, 13]] as const).map(([x, y], i) => ({ p: P(x, y, h - 4 + (i % 3) * 3), el: mk("ellipse", { class: "sea-coin", rx: 8.5, ry: 5 }, g) }));
  plate("sea-side sea-soft", [P(-a, b, h), P(a, b, h), P(a, b, 0), P(-a, b, 0)]);
  plate("sea-side", [P(a, b, h), P(a, -b, h), P(a, -b, 0), P(a, b, 0)]);
  const strap = (x: number) => open([P(x, b, h), P(x, b, 0)]);
  mk("path", { class: "sea-crease", d: [strap(-26), strap(-20), strap(20), strap(26), open([P(-a, b, h - 6), P(a, b, h - 6), P(a, -b, h - 6)])].join("") }, g);
  const [lx, ly] = P(0, b, h - 9);
  mk("circle", { class: "sea-coin", cx: r2(lx), cy: r2(ly), r: 4.6 }, g);
  g.append(lid.top, lid.bands);
  const lift = spring(0.62, { k: 46, c: 7.5, eps: 0.002 });
  let was = 0;
  return ({ dt, t, ptr }) => {
    const close = near(ptr, [at[0], at[1] - 30], 110) > 0.2;
    lift.t = close ? 1.75 : 0.62 + Math.max(0, Math.sin(t * 0.7)) ** 8 * 0.18;
    stepS(lift, dt);
    if (close && was <= 0) {
      for (let i = 0; i < 5; i++) puff([at[0] + (i - 2) * 13, at[1] - 34 - (i % 2) * 9]);
      was = 2.4;
    }
    was -= dt;
    const [c, s] = [Math.cos(lift.x), Math.sin(lift.x)];
    // A point on the lid: along the hinge, out from it, and up from its own floor.
    const L = (x: number, out: number, up: number) => P(x, -b + out * c - up * s, h + out * s + up * c);
    const [w, k] = [b * 2, 12];
    lid.inside.setAttribute("d", poly([L(-a, 0, 0), L(a, 0, 0), L(a, w, 0), L(-a, w, 0)]));
    lid.back.setAttribute("d", poly(hull([L(-a, 0, 0), L(a, 0, 0), L(a, w, 0), L(-a, w, 0), L(-a, 6, k), L(a, 6, k), L(a, w - 6, k), L(-a, w - 6, k)])));
    // Past a right angle we only see its inside; before that, its top is in front of the coins.
    const over = lift.x < 0.95;
    lid.top.setAttribute("d", over ? poly([L(-a, 6, k), L(a, 6, k), L(a, w - 6, k), L(-a, w - 6, k)]) : "");
    lid.bands.setAttribute("d", over ? [-23, 23].map((x) => open([L(x, 6, k), L(x, w - 6, k), L(x, w, 0)])).join("") : "");
    coins.forEach(({ p, el }, i) => {
      el.setAttribute("cx", String(r2(p[0])));
      el.setAttribute("cy", String(r2(p[1] - clamp(lift.x - 0.62, 0, 1.2) * (3 + (i % 3) * 3))));
    });
  };
}

/** A starfish, five soft arms and a row of dots on each. */
export function starfish(parent: Element, at: Vec2, size: number, turn: number) {
  const g = mk("g", { transform: `translate(${n2(at)})scale(${size} ${r2(size * 0.62)})rotate(${turn})` }, parent);
  const pt = (r: number, a: number): Vec2 => [Math.sin(a) * r, -Math.cos(a) * r];
  const w = (Math.PI * 2) / 5;
  let d = "";
  let dots = "";
  for (let i = 0; i < 5; i++) {
    const a = i * w;
    d += `${i ? "L" : "M"}${n2(pt(9, a - w / 2))}C${n2(pt(14, a - 0.34))} ${n2(pt(27, a - 0.2))} ${n2(pt(27, a))}C${n2(pt(27, a + 0.2))} ${n2(pt(14, a + 0.34))} ${n2(pt(9, a + w / 2))}`;
    for (const r of [7, 13, 19]) {
      const p = pt(r, a);
      dots += `M${r2(p[0] - 1)} ${r2(p[1])}a1 1 0 1 0 2 0a1 1 0 1 0-2 0`;
    }
  }
  mk("path", { class: "sea-star", d: `${d}Z` }, g);
  mk("path", { class: "sea-pit", d: dots }, g);
}
