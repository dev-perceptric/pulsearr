import { Cam, clamp, facing, hull, open, poly, prism, proj, r2, ringAt, rings, rrect, run, unproj, type Projector, type Ring, type Vec2 } from "../../lib/hairline/iso.ts";
import { EASE_LIFT } from "../../lib/hairline/motion.ts";
import { mk } from "../../lib/hairline/stage.ts";
import { HEART } from "./rig.ts";

// The things around Otto, as Hairline draws solids: plates filled with white and painted back to front, a silhouette, one
// pale crease on the lid, and a blue edge on the one that matters. World units: x runs to the lower right, y to the
// lower left, z up.

export const C = Cam(45, 0.5, 1);
C.ox = 200;
C.oy = 236;
export const P: Projector = proj(C);
export const ground = (p: Vec2): Vec2 => unproj(C, p[0], p[1], 0);
const front = facing(C);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: Vec2, b: Vec2, t: number): Vec2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/** How far `t` is from `a` to `b`, eased. */
export const part = (t: number, a: number, b: number) => EASE_LIFT(clamp((t - a) / (b - a), 0, 1));
/** Up from `a`, held, and back down before `b`. */
export const during = (t: number, a: number, b: number, edge = 0.4) => part(t, a, a + edge) * (1 - part(t, b - edge, b));

const attrs = (el: Element, a: Record<string, string | number>) => {
  for (const k in a) {
    const v = typeof a[k] === "number" ? String(r2(a[k] as number)) : (a[k] as string);
    if (el.getAttribute(k) !== v) el.setAttribute(k, v);
  }
};
export const show = (el: Element, o: number) => attrs(el, { opacity: clamp(o, 0, 1) });

export type Solid = { g: SVGGElement; set(z0: number, z1: number, hi?: boolean, dx?: number, dy?: number): void };
function made(parent: Element, outer: Ring, inner: Ring): Solid {
  const g = mk("g", {}, parent);
  const sil = mk("path", { class: "la-edge" }, g);
  const crease = mk("path", { class: "la-crease" }, g);
  return {
    g,
    set(z0, z1, hi = false, dx = 0, dy = 0) {
      const move = (r: Ring) => (dx || dy ? r.map((q) => ({ ...q, u: q.u + dx, v: q.v + dy })) : r);
      const p = prism(P, front, move(outer), move(inner), z0, z1);
      attrs(sil, { d: p.sil, class: hi ? "la-edge la-hi" : "la-edge" });
      attrs(crease, { d: p.crease });
    },
  };
}
/** A rounded box over a rectangle on the floor. */
export const box = (parent: Element, x0: number, y0: number, x1: number, y1: number, r = 5, b = 2.2) => made(parent, ...rings(x0, y0, x1, y1, r, b));
/** A round slab: `r` its radius. */
export const disc = (parent: Element, x: number, y: number, r: number, b = 2.4) => made(parent, rrect(x - r, y - r, x + r, y + r, r, 14), rrect(x - r + b, y - r + b, x + r - b, y + r - b, r - b, 14));

/** What everything stands on. */
export function plinth(parent: Element, half = 92, round = 22) {
  const [a, b] = [rrect(-half, -half, half, half, round, 8), rrect(-half + 5, -half + 5, half - 5, half - 5, round - 5, 8)];
  mk("path", { class: "la-edge", d: poly(hull(ringAt(P, a, 0).concat(ringAt(P, a, -11)))) }, parent);
  mk("path", { class: "la-crease", d: open(ringAt(P, run(a, front), 0)) }, parent);
  mk("path", { class: "la-crease", d: poly(ringAt(P, b, 0)) }, parent);
}
export const pad = (parent: Element, x = 0, y = 0, r = 88) => disc(parent, x, y, r, 5).set(-11, 0);

export const path = (parent: Element, cls: string, d = "") => mk("path", { class: cls, d }, parent);
export const draw = (el: Element, d: string) => attrs(el, { d });
export const line = (pts: readonly Vec2[]) => open(pts);

/** A person: a round head over a round body, standing at a point. */
export function pawn(parent: Element) {
  const g = mk("g", {}, parent);
  mk("path", { class: "la-edge", d: "M-9-3C-9-14-6-20 0-20 6-20 9-14 9-3 9 1.5-9 1.5-9-3Z" }, g);
  mk("circle", { class: "la-edge", cx: 0, cy: -25.5, r: 6.8 }, g);
  return {
    g,
    set(p: Vec2, { hi = false, size = 1, o = 1, tilt = 0 }: { hi?: boolean; size?: number; o?: number; tilt?: number } = {}) {
      attrs(g, { transform: `translate(${r2(p[0])} ${r2(p[1])})rotate(${r2(tilt)})scale(${r2(size)})`, opacity: clamp(o, 0, 1), class: hi ? "la-on" : "" });
    },
  };
}

/** A circle on the floor, as it looks from here. */
export function ring(parent: Element, cls = "la-ring") {
  const el = mk("ellipse", { class: cls }, parent);
  return {
    el,
    set(p: Vec2, r: number, o = 1) {
      attrs(el, { cx: p[0], cy: p[1], rx: r, ry: r / 2, opacity: clamp(o, 0, 1) });
    },
  };
}
export function dot(parent: Element, r = 3.4, cls = "la-dot") {
  const el = mk("circle", { class: cls, r }, parent);
  return { el, set: (p: Vec2, o = 1) => attrs(el, { cx: p[0], cy: p[1], opacity: clamp(o, 0, 1) }) };
}

export function heart(parent: Element) {
  const el = mk("path", { class: "la-heart", d: HEART }, parent);
  return (p: Vec2, size: number, o = 1, turn = 0) => attrs(el, { transform: `translate(${r2(p[0])} ${r2(p[1])})rotate(${r2(turn)})scale(${r2(size)})`, opacity: clamp(o, 0, 1) });
}
/** Hearts that rise from a point, one after another, for as long as `on`. */
export function hearts(parent: Element, count = 5, rise = 74) {
  const all = Array.from({ length: count }, () => heart(parent));
  return (from: Vec2, t: number, on: number) =>
    all.forEach((h, i) => {
      const k = (t / 2.2 + i / count) % 1;
      const side = i % 2 ? 1 : -1;
      h([from[0] + side * (18 + i * 9) + Math.sin(k * 6 + i) * 7, from[1] - k * rise], 0.45 + 0.4 * Math.sin(Math.PI * k), on * Math.sin(Math.PI * k), side * 14);
    });
}
