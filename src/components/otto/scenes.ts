import { clamp, r2, type Vec2 } from "../../lib/hairline/iso.ts";
import { spring, stepS } from "../../lib/hairline/motion.ts";
import { mk } from "../../lib/hairline/stage.ts";
import { box, disc, dot, draw, during, ground, hearts, lerp, line, mix, P, pad, part, path, pawn, plinth, ring, show } from "./props.ts";
import type { Ask } from "./rig.ts";

// One short story for each screen that has nothing to show yet, and for each step of a setup. Each is a loop that a
// still frame of (`rest`, for people who asked for less motion) also explains. No words and no numbers inside.

export type Frame = {
  dt: number;
  /** Seconds since it started; the rest frame's time when motion is reduced. */
  t: number;
  still: boolean;
  /** The pointer over the drawing, in its units. */
  ptr: Vec2 | null;
  /** How far a setup step is, 0 to 1. Null when nothing sets it. */
  level: number | null;
  /** The step this belongs to is done. */
  done: boolean;
};
export type Kit = { back: SVGGElement; front: SVGGElement };
export type Play = {
  /** Where he stands and his size. */
  otto: { x: number; y: number; scale: number };
  rest: number;
  tick(f: Frame): Ask;
};
type Build = (k: Kit) => Play;

const near = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Bars he pats up one by one: Overview and Revenue before Stripe. */
const chart: Build = ({ back, front }) => {
  plinth(back);
  const bars = [92, 70, 52, 36, 22].map((h, i) => {
    const y = -74 + i * 31;
    return { h, y, top: spring(6, { k: 120, c: 11, eps: 0.05 }), solid: box(front, 50, y - 11, 74, y + 11, 5) };
  });
  const cheer = hearts(front, 3);
  return {
    otto: { x: 148, y: 226, scale: 0.8 },
    rest: 5,
    tick({ dt, t, ptr, done }) {
      const k = done ? 5 : t % 7.6;
      let hand: Vec2 | null = null;
      let look: Vec2 | null = null;
      // The one the pointer is on, else the one he's at, else the tallest.
      let on = ptr ? bars.reduce((a, b, i) => (Math.abs(P(62, b.y, 0)[0] - ptr[0]) < Math.abs(P(62, bars[a]!.y, 0)[0] - ptr[0]) ? i : a), 0) : 0;
      const over = ptr && near(ptr, P(62, bars[on]!.y, 30)) < 60;
      for (const [i, b] of bars.entries()) {
        const at = 0.5 + (4 - i) * 0.72;
        const up = k > at + 0.34 && k < 6.7;
        b.top.t = (up ? b.h : 6) + (over && on === i ? 12 : 0);
        if (k > at - 0.12 && k < at + 0.6) {
          const p = P(62, b.y, b.top.x);
          hand = [p[0], p[1] - 3 - 12 * (1 - during(k, at - 0.1, at + 0.45, 0.22))];
          if (!over) on = i;
        }
      }
      for (const [i, b] of bars.entries()) {
        stepS(b.top, dt);
        b.solid.set(0, Math.max(2, b.top.x), i === on);
      }
      const p = P(62, bars[on]!.y, bars[on]!.top.x);
      look = p;
      const glad = k > 4.4 && k < 6.5;
      cheer([148, 118], t, glad ? 1 : 0);
      return { look: glad ? null : look, right: hand, mood: glad ? "cheer" : "calm" };
    },
  };
};

/** People walk by; he taps one, who turns blue: Visitors. */
const people: Build = ({ back, front }) => {
  plinth(back);
  path(back, "la-dash", line([P(-86, 58, 0), P(86, 58, 0)]));
  const all = [0, 1, 2].map(() => pawn(front));
  const love = hearts(front, 2, 30);
  const span = 7.5;
  return {
    otto: { x: 226, y: 216, scale: 0.8 },
    rest: 4.4,
    tick({ t, ptr }) {
      let look: Vec2 | null = null;
      let hand: Vec2 | null = null;
      let glad = 0;
      let spot: Vec2 = [0, 0];
      const order = all.map((who, i) => ({ who, i, k: (t / span + i / 3) % 1 })).sort((a, b) => a.k - b.k);
      for (const { who, i, k } of order) {
        const x = lerp(-92, 92, k);
        const pays = i === 0;
        const lit = pays && k > 0.5;
        const p = P(x, 58, Math.abs(Math.sin(k * 40)) * 4.5);
        who.set(p, { hi: lit, size: 1.12 * Math.min(1, part(k, 0, 0.09), 1 - part(k, 0.91, 1)) + 0.001, tilt: Math.sin(k * 40) * 3 });
        if (pays) {
          const reach = during(k, 0.41, 0.6, 0.08);
          if (reach > 0.02) hand = [p[0] + 5, p[1] - 36 - 10 * (1 - reach)];
          if (k > 0.5 && k < 0.78) {
            glad = during(k, 0.5, 0.78, 0.06);
            spot = p;
          }
        }
        if (k > 0.2 && k < 0.62 && (!look || pays)) look = [p[0], p[1] - 24];
        if (ptr && near(ptr, [p[0], p[1] - 16]) < 24) look = p;
      }
      love([spot[0], spot[1] - 36], t, glad);
      return { look, left: hand, mood: glad > 0.5 && !hand ? "cheer" : "calm" };
    },
  };
};

// What visitors come through, laid flat on a tile: a search, a chat, a letter and a link.
const SIGNS = ["M-4-4m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 3 12 12", "M-12-9H12V6H-1L-8 12V6H-12Z", "M-13-9H13V9H-13ZM-13-9 0 2 13-9", "M-3-5H-7a5 5 0 0 0 0 10H-3M3-5H7a5 5 0 0 1 0 10H3M-5 0H5"];

/** Four ways in, each sending dots to him: Channels. */
const channels: Build = ({ back, front }) => {
  const home: Vec2 = [200, 240];
  const spots: Vec2[] = [[78, 178], [322, 178], [90, 262], [310, 262]];
  const links = spots.map((s) => path(back, "la-dash", line([s, home])));
  pad(back, 0, 8, 74);
  const tiles = spots.map((s, i) => {
    const [x, y] = ground(s);
    const g = i < 2 ? back : front;
    const solid = box(g, x - 26, y - 26, x + 26, y + 26, 8, 3);
    const lift = spring(0, { k: 110, c: 13, eps: 0.05 });
    // Flat on the lid: turned with the floor and squeezed as it is.
    const sign = mk("path", { class: "la-sign", d: SIGNS[i]! }, mk("g", {}, g));
    return { x, y, solid, sign, lift };
  });
  const beads = Array.from({ length: 5 }, () => dot(front, 3.6));
  return {
    otto: { x: 200, y: 238, scale: 0.78 },
    rest: 1.1,
    tick({ dt, t, ptr }) {
      const beat = 2;
      const turn = [0, 3, 1, 2][Math.floor(t / beat) % 4]!;
      const over = ptr ? spots.findIndex((s) => near(ptr, [s[0], s[1] - 6]) < 40) : -1;
      const on = over >= 0 ? over : turn;
      const k = (t % beat) / beat;
      tiles.forEach((a, i) => {
        a.lift.t = i === on ? 13 : 0;
        stepS(a.lift, dt);
        a.solid.set(-6, 3 + a.lift.x, i === on);
        const c = P(a.x, a.y, 3 + a.lift.x);
        a.sign.setAttribute("transform", `matrix(.7071 .3536 -.7071 .3536 ${r2(c[0])} ${r2(c[1])})rotate(-45)`);
        a.sign.setAttribute("class", i === on ? "la-sign la-hi" : "la-sign");
        links[i]!.setAttribute("class", i === on ? "la-dash la-hi" : "la-dash");
      });
      beads.forEach((b, i) => {
        const p = clamp(k * 1.7 - i * 0.16, 0, 1);
        b.set(mix(spots[on]!, home, 0.2 + p * 0.5), Math.sin(Math.PI * p));
      });
      const s = spots[on]!;
      return { look: [s[0], s[1] - 14], [s[0] < 200 ? "left" : "right"]: during(k, 0.02, 0.9, 0.2) > 0.4 ? ([s[0] + (s[0] < 200 ? 37 : -37), s[1] - 20] as Vec2) : null, mood: "calm" };
    },
  };
};

/** Cards ride past and he stamps each: the Feed. */
const feed: Build = ({ back, front }) => {
  plinth(back, 84);
  const belt = box(front, -112, 44, 112, 88, 14, 4);
  belt.set(0, 13);
  const treads = Array.from({ length: 9 }, () => path(front, "la-crease"));
  const cards = [0, 1, 2, 3].map(() => box(front, -17, -14, 17, 14, 4, 2));
  const press = spring(0, { k: 260, c: 16, eps: 0.02 });
  const span = 8;
  return {
    otto: { x: 224, y: 212, scale: 0.8 },
    rest: 4.3,
    tick({ dt, t, ptr }) {
      // The pointer over the belt slows it, as Hairline's does.
      const move = t;
      treads.forEach((d, i) => {
        const x = lerp(-104, 104, (move / span + i / 9) % 1);
        draw(d, line([P(x, 50, 13), P(x, 82, 13)]));
      });
      let look: Vec2 | null = null;
      let hand: Vec2 | null = null;
      const order = cards.map((c, i) => ({ c, i, k: (move / span + i / 4) % 1 })).sort((a, b) => a.k - b.k);
      press.t = 0;
      for (const { c, i, k } of order) {
        const x = lerp(-94, 94, k);
        const size = Math.min(part(k, 0, 0.08), 1 - part(k, 0.92, 1));
        const stamped = k > 0.52;
        const tall = 13 + (i % 2 ? 15 : 10) * size;
        c.set(13, tall - (Math.abs(k - 0.52) < 0.02 ? 3 : 0), stamped, x, 66);
        show(c.g, size);
        const p = P(x, 66, tall);
        const reach = during(k, 0.42, 0.6, 0.07);
        if (reach > 0.02) hand = [p[0] + 2, p[1] - 4 - 26 * (1 - during(k, 0.47, 0.57, 0.05))];
        if (k > 0.28 && k < 0.62) look = p;
        if (ptr && near(ptr, p) < 24) look = p;
      }
      stepS(press, dt);
      return { look, left: hand, mood: "calm" };
    },
  };
};

/** Coins fall on a stack that never gets full: importing from Stripe. */
const coins: Build = ({ back, front }) => {
  plinth(back);
  const [x, y] = [54, -26];
  const slot = ring(back, "la-crease");
  slot.set(P(x, y, 0), 38);
  const every = 1.15;
  const thick = 11;
  const tall = 6;
  const all = Array.from({ length: tall + 2 }, () => disc(front, x, y, 27, 5));
  return {
    otto: { x: 142, y: 230, scale: 0.8 },
    rest: 0.8,
    tick({ t, done }) {
      const n = Math.floor(t / every);
      const k = t / every - n;
      let look: Vec2 = P(x, y, 60);
      // Coin n + 1 falls while the ones under it sink by one.
      const sink = part(k, 0.58, 1);
      for (let i = 0; i < all.length; i++) {
        const age = all.length - 1 - i; // the last one drawn is the newest
        const seat = (tall - age - 0) * thick - sink * thick;
        const fall = age === 0 ? (1 - Math.min(1, k / 0.55) ** 2) * 128 : 0;
        const z = seat + fall;
        const coin = all[i]!;
        coin.set(Math.max(0, z), Math.max(0, z + thick - 1.4), age === 0 || (done && age < 3));
        show(coin.g, z + thick - 1.4 <= 0.6 ? 0 : age === 0 ? part(k, 0, 0.2) : 1);
        if (age === 0) look = P(x, y, z + 4);
      }
      const land = during(k, 0.5, 0.85, 0.12);
      const top = P(x, y, tall * thick + 4);
      return { look, right: [top[0] - 36, top[1] + 22 - land * 9], mood: done ? "cheer" : "calm" };
    },
  };
};

/** Rings spread from a small mast while he watches the edge: waiting for the first visit. Then someone comes. */
const waiting: Build = ({ back, front }) => {
  plinth(back);
  const foot: Vec2 = P(48, 18, 0);
  const rings = [0, 1, 2].map(() => ring(back));
  const base = disc(front, 48, 18, 13);
  base.set(0, 7);
  path(front, "la-edge", line([P(48, 18, 7), P(48, 18, 62)]));
  const bulb = dot(front, 6, "la-edge");
  const top = P(48, 18, 67);
  const guest = pawn(front);
  const love = hearts(front, 4);
  const come = spring(0, { k: 26, c: 9, eps: 0.002 });
  return {
    otto: { x: 142, y: 228, scale: 0.8 },
    rest: 1.6,
    tick({ dt, t, done }) {
      rings.forEach((r, i) => {
        const k = (t / 3.6 + i / 3) % 1;
        r.set(foot, 12 + k * 78, (1 - k) * (done ? 0 : 1));
      });
      bulb.set(top);
      bulb.el.setAttribute("class", done || (t / 1.2) % 1 < 0.45 ? "la-edge la-hi" : "la-edge");
      come.t = done ? 1 : 0;
      stepS(come, dt);
      const p = P(lerp(96, 62, come.x), 66, Math.abs(Math.sin(come.x * 14)) * 5 * (1 - come.x));
      guest.set(p, { hi: true, size: 1.15 * clamp(come.x * 3, 0.001, 1), o: clamp(come.x * 4, 0, 1) });
      love([p[0], p[1] - 36], t, done ? come.x : 0);
      if (done) return { look: come.x < 0.9 ? p : null, mood: come.x > 0.7 ? "cheer" : "calm" };
      // He looks to one side, then the other, and taps the mast.
      const side = Math.sin(t * 0.8);
      const tap = during(t % 5.2, 3.6, 4.6, 0.25);
      return { look: [142 + (side > 0.2 ? 190 : side < -0.2 ? -190 : 0), 190], right: tap > 0.05 ? [top[0] - 9, top[1] + 9 - Math.abs(Math.sin(t * 9)) * 5] : null, mood: "look" };
    },
  };
};

let clips = 0;
/** A magnifier over a blank ruled page: nobody matches. */
const search: Build = ({ back, front }) => {
  plinth(back);
  const page = box(front, -26, 2, 78, 80, 7, 0.1);
  page.set(0, 3);
  const rows = Array.from({ length: 6 }, (_, i): [Vec2, Vec2] => [P(-14 + i * 16, 12, 3), P(-14 + i * 16, [70, 52, 66, 40, 70, 58][i]!, 3)]);
  rows.forEach((r) => path(front, "la-rule", line(r)));
  const id = `otto-lens-${++clips}`;
  const clip = mk("circle", { r: 24 }, mk("clipPath", { id }, front));
  const glass = mk("g", {}, front);
  const handle = path(glass, "la-ink");
  const pane = mk("circle", { class: "la-ink", r: 25 }, glass);
  const inside = path(mk("g", { "clip-path": `url(#${id})` }, glass), "la-rule la-wide");
  const at = { x: spring(214, { k: 60, c: 13 }), y: spring(262, { k: 60, c: 13 }) };
  return {
    otto: { x: 188, y: 208, scale: 0.8 },
    rest: 1,
    tick({ dt, t, ptr }) {
      const own: Vec2 = [190 + Math.sin(t * 0.9) * 34, 258 + Math.sin(t * 1.8) * 8];
      const to = ptr && ptr[1] > 215 ? ptr : own;
      at.x.t = clamp(to[0], 148, 236);
      at.y.t = clamp(to[1], 244, 276);
      stepS(at.x, dt);
      stepS(at.y, dt);
      const p: Vec2 = [at.x.x, at.y.x];
      const hand: Vec2 = [p[0] + 38, p[1] - 24];
      draw(handle, line([[p[0] + 21, p[1] - 14], hand]));
      for (const c of [clip, pane]) {
        c.setAttribute("cx", String(r2(p[0])));
        c.setAttribute("cy", String(r2(p[1])));
      }
      const big = (q: Vec2): Vec2 => [p[0] + (q[0] - p[0]) * 1.7, p[1] + (q[1] - p[1]) * 1.7];
      draw(inside, rows.map(([a, b]) => line([big(a), big(b)])).join(""));
      // Every so often he looks up at us: nothing here.
      return { look: t % 7 > 5.6 ? null : p, right: hand, mood: t % 7 > 5.6 ? "worried" : "look" };
    },
  };
};

/** Asleep until something happens: a quiet range. */
const quiet: Build = ({ back, front }) => {
  pad(back);
  const zs = [0, 1, 2].map(() => path(front, "la-face", "M-4-5H4L-4 5H4"));
  return {
    otto: { x: 200, y: 240, scale: 0.92 },
    rest: 2.1,
    tick({ t }) {
      zs.forEach((z, i) => {
        const k = (t / 4.2 + i / 3) % 1;
        z.setAttribute("transform", `translate(${r2(262 + k * 34 + Math.sin(k * 7) * 5)} ${r2(150 - k * 74)})rotate(${r2(-8 + k * 18)})scale(${r2(0.7 + k * 0.9)})`);
        show(z, Math.sin(Math.PI * k));
      });
      return { mood: "sleep" };
    },
  };
};

/** The plug and the wall: brought close while a setup goes on, in when it's done, on the floor when it came out. */
const cable =
  (out: boolean): Build =>
  ({ back, front }) => {
    plinth(back);
    const [wx, wy] = [52, -46];
    const wall = box(back, wx - 34, wy - 9, wx + 34, wy + 9, 5);
    wall.set(0, 70);
    // The two holes, on the side that faces him.
    const hole = (dx: number): Vec2 => P(wx + dx, wy + 9, 36);
    const [a, b] = [hole(-8), hole(8)];
    for (const h of [a, b]) path(back, "la-ink", line([[h[0], h[1] - 3.5], [h[0], h[1] + 3.5]]));
    const cord = path(front, "la-ink la-open");
    const beads = [0, 1, 2].map(() => dot(front, 3.4));
    const plug = mk("g", {}, front);
    const pins = mk("path", { class: "la-ink", d: "M-2-5H-13M-2 5H-13" }, plug);
    const body = mk("path", { class: "la-ink", d: "M-2-11H9C17-11 20-6 20 0 20 6 17 11 9 11H-2Z" }, plug);
    const sparks = path(front, "la-face la-hi");
    const pos = { x: spring(208, { k: 70, c: 13 }), y: spring(262, { k: 70, c: 13 }), turn: spring(154, { k: 70, c: 12 }) };
    const love = hearts(front, 4);
    const seat = mix(a, b, 0.5);
    return {
      otto: { x: 128, y: 228, scale: 0.8 },
      rest: out ? 0.4 : 1.9,
      tick({ dt, t, done, level }) {
        const inn = done && !out;
        // Close, a little closer, back again.
        const go = out ? 0 : clamp(0.45 + 0.3 * Math.sin(t * 1.5) + (level ?? 0) * 0.2, 0, 0.86);
        const lying: Vec2 = [232, 272];
        const near: Vec2 = [seat[0] - 24, seat[1] + 12];
        const to: Vec2 = out ? [lying[0] + Math.sin(t * 13) * during(t % 3.4, 0.2, 0.9, 0.2) * 2, lying[1]] : inn ? [seat[0] - 2, seat[1] + 1] : mix([near[0] - 26, near[1] + 26], near, go);
        pos.x.t = to[0];
        pos.y.t = to[1];
        pos.turn.t = out ? 168 : 154;
        for (const s of Object.values(pos)) stepS(s, dt);
        const p: Vec2 = [pos.x.x, pos.y.x];
        plug.setAttribute("transform", `translate(${r2(p[0])} ${r2(p[1])})rotate(${r2(pos.turn.x)})`);
        show(pins, inn && Math.hypot(p[0] - seat[0], p[1] - seat[1]) < 9 ? 0 : 1);
        body.setAttribute("class", inn ? "la-ink la-hi" : "la-ink");
        const r = (pos.turn.x * Math.PI) / 180;
        const tail: Vec2 = [p[0] + Math.cos(r) * 20, p[1] + Math.sin(r) * 20];
        const end: Vec2 = [268, 296];
        const c1: Vec2 = [tail[0] - 46, tail[1] + 24];
        const c2: Vec2 = [168, 326];
        draw(cord, `M${r2(tail[0])} ${r2(tail[1])}C${r2(c1[0])} ${r2(c1[1])} ${c2[0]} ${c2[1]} ${end[0]} ${end[1]}`);
        beads.forEach((d, i) => {
          const k = 1 - ((t / 1.8 + i / 3) % 1);
          const m = 1 - k;
          const on = (n: 0 | 1) => m ** 3 * tail[n] + 3 * m * m * k * c1[n] + 3 * m * k * k * c2[n] + k ** 3 * end[n];
          d.set([on(0), on(1)], inn ? Math.sin(Math.PI * k) : 0);
        });
        const zap = out ? during(t % 3.4, 0.2, 0.9, 0.12) : 0;
        draw(sparks, [-160, -200, 120].map((g, i) => line([13, 22 + (i % 2) * 4].map((d): Vec2 => [seat[0] + Math.cos((g * Math.PI) / 180) * d, seat[1] + Math.sin((g * Math.PI) / 180) * d]))).join(""));
        show(sparks, zap);
        love([128, 116], t, inn ? 1 : 0);
        if (out) return { look: t % 3.4 < 1.7 ? seat : lying, mood: "worried" };
        return { look: inn ? null : p, right: inn ? null : [p[0] - 14, p[1] - 6], mood: inn ? "cheer" : "calm" };
      },
    };
  };

/** A website: a page whose lines type themselves, and one blue line he puts in. */
const site: Build = ({ back, front }) => {
  plinth(back);
  const x = 44;
  const on = (u: number, v: number): Vec2 => P(x, lerp(74, -78, u), lerp(100, 6, v));
  const slab = (d: number) => [on(0, 0), on(1, 0), on(1, 1), on(0, 1)].map(([a, b]): Vec2 => [a + d, b + d * 0.5]);
  const round = (q: Vec2[]) => {
    // Corners cut with a curve, whatever the plane.
    let d = "";
    q.forEach((p, i) => {
      const prev = q[(i + 3) % 4]!;
      const next = q[(i + 1) % 4]!;
      const cut = (to: Vec2) => mix(p, to, 7 / near(p, to));
      const [s, e] = [cut(prev), cut(next)];
      d += `${i ? "L" : "M"}${r2(s[0])} ${r2(s[1])}Q${r2(p[0])} ${r2(p[1])} ${r2(e[0])} ${r2(e[1])}`;
    });
    return `${d}Z`;
  };
  path(front, "la-edge", round(slab(-7)));
  path(front, "la-edge", round(slab(0)));
  path(front, "la-crease", line([on(0, 0.17), on(1, 0.17)]));
  [0.07, 0.13, 0.19].forEach((u) => dot(front, 2.1, "la-crease").set(on(u, 0.085)));
  const lengths = [0.42, 0.6, 0.66, 0.5, 0.34];
  const indent = [0.1, 0.18, 0.18, 0.18, 0.1];
  const rows = lengths.map((_, i) => path(front, i === 2 ? "la-row la-hi" : "la-row"));
  const caret = path(front, "la-face la-hi");
  const love = hearts(front, 4);
  return {
    otto: { x: 122, y: 230, scale: 0.8 },
    rest: 4.2,
    tick({ t, level, done }) {
      const k = done || level != null ? 5 : t % 7.4;
      // With a level: the address first (0), then the lines (1). On its own it types, adds the blue one and rests.
      const typed = (i: number) => (level == null && !done ? part(k, [0.3, 0.7, 2.6, 1.1, 1.5][i]!, [0.8, 1.2, 3.3, 1.5, 1.9][i]!) : i === 2 ? part(level ?? 1, 0.5, 1) : part((level ?? 1) * 2, 0, 1)) * (level == null && !done ? 1 - part(k, 6.7, 7.2) : 1);
      let tip: Vec2 = on(0.18, 0.55);
      rows.forEach((r, i) => {
        const v = 0.32 + i * 0.14;
        const w = lengths[i]! * typed(i);
        draw(r, w > 0.01 ? line([on(indent[i]!, v), on(indent[i]! + w, v)]) : "");
        if (i === 2) tip = on(indent[2]! + w, v);
      });
      draw(caret, line([[tip[0] + 6, tip[1] - 3], [tip[0] + 6, tip[1] + 9]]));
      show(caret, !done && (t * 1.7) % 1 < 0.55 ? 1 : 0);
      love([122, 116], t, done ? 1 : 0);
      const busy = level == null ? k > 2.3 && k < 3.6 : level > 0.5 && level < 1;
      return { look: done ? null : [tip[0], tip[1]], right: done ? null : busy ? [tip[0] - 2, tip[1] + 3] : null, mood: done ? "cheer" : "calm" };
    },
  };
};

/** Steps up to a flag. The higher the goal, the higher the top step. */
const goal: Build = ({ back, front }) => {
  plinth(back);
  const steps = [0, 1, 2].map((i) => box(front, 34, -80 + i * 42, 78, -42 + i * 42, 6));
  const pole = path(front, "la-ink la-open");
  const cloth = path(front, "la-ink la-flag");
  const top = spring(46, { k: 90, c: 13, eps: 0.02 });
  const love = hearts(front, 4);
  return {
    otto: { x: 136, y: 228, scale: 0.8 },
    rest: 1,
    tick({ dt, t, level, done, ptr }) {
      top.t = 26 + 60 * (level ?? 0.5 + 0.28 * Math.sin(t * 0.9)) + (ptr && ptr[0] > 220 ? 8 : 0);
      stepS(top, dt);
      steps[0]!.set(0, top.x, true);
      steps[1]!.set(0, top.x * 0.62);
      steps[2]!.set(0, top.x * 0.3);
      const foot = P(56, -61, top.x);
      const tip: Vec2 = [foot[0], foot[1] - 62];
      draw(pole, line([foot, tip]));
      const wave = (u: number, base: number): Vec2 => [tip[0] + u * 40, tip[1] + base + Math.sin(u * 5 - t * 4.4) * 3.4 * u + u * 3];
      const edge = (base: number) => Array.from({ length: 9 }, (_, i) => wave(i / 8, base));
      draw(cloth, `${line([...edge(2), ...edge(25).reverse()])}Z`);
      love([tip[0], tip[1] - 6], t, done ? 1 : 0);
      return { look: done ? null : [tip[0] + 16, tip[1] + 14], right: done ? null : [foot[0] - 5, foot[1] - 25], mood: done ? "cheer" : "calm" };
    },
  };
};

/** Letters fly to empty seats and people pop up in them: the team. */
const team: Build = ({ back, front }) => {
  plinth(back);
  const seats: [number, number][] = [[-58, 62], [16, 66], [66, 10]];
  const spots = seats.map(([x, y]) => {
    const seat = disc(front, x, y, 21, 4);
    seat.set(0, 7);
    return { p: P(x, y, 7), who: pawn(front), up: spring(0, { k: 150, c: 11, eps: 0.002 }), seat };
  });
  const letter = mk("g", {}, front);
  mk("path", { class: "la-ink", d: "M-13-9H13V9H-13ZM-13-9 0 2 13-9" }, letter);
  return {
    otto: { x: 200, y: 208, scale: 0.78 },
    rest: 5,
    tick({ dt, t, level, done }) {
      const k = t % 8;
      const set = level == null ? null : Math.round(level * 3);
      let sent: Vec2 | null = null;
      let from: "left" | "right" = "left";
      spots.forEach((s, i) => {
        const at = 0.4 + i * 1.5;
        s.up.t = done || (set == null ? k > at + 0.95 && k < 7.4 : i < set) ? 1 : 0;
        stepS(s.up, dt);
        s.who.set([s.p[0], s.p[1] - 1], { hi: i === 0 || done, size: Math.max(0.001, 1.15 * s.up.x), o: clamp(s.up.x * 3, 0, 1) });
        s.seat.set(0, 7, s.up.t === 0 && set === i);
        if (set == null && !done && k > at && k < at + 1) {
          const u = part(k, at, at + 1);
          from = s.p[0] < 200 ? "left" : "right";
          const start: Vec2 = [200 + (from === "left" ? -84 : 84), 170];
          const p = mix(start, [s.p[0], s.p[1] - 12], u);
          sent = [p[0], p[1] - Math.sin(Math.PI * u) * 34];
          letter.setAttribute("transform", `translate(${r2(sent[0])} ${r2(sent[1])})rotate(${r2(Math.sin(u * 6) * 12)})scale(${r2(1 - 0.35 * u)})`);
        }
      });
      show(letter, sent ? 1 : 0);
      const glad = done || (set == null && k > 5 && k < 7.3);
      return { look: sent, [from]: sent && k ? ([200 + (from === "left" ? -82 : 82), 176] as Vec2) : null, mood: glad ? "cheer" : "calm" };
    },
  };
};

/** He waves: sign-in and the start of a setup. */
const hello: Build = ({ back }) => {
  pad(back);
  return { otto: { x: 200, y: 240, scale: 0.92 }, rest: 0, tick: () => ({ mood: "wave" }) };
};

/** A new customer: he jumps and hearts go up. */
const won: Build = ({ back, front }) => {
  pad(back);
  const love = hearts(front, 7);
  return {
    otto: { x: 200, y: 240, scale: 0.92 },
    rest: 1,
    tick({ t }) {
      love([200, 112], t, 1);
      return { mood: "cheer" };
    },
  };
};

/** Someone leaves: a person walks off and he waves after them. */
const bye: Build = ({ back, front }) => {
  plinth(back);
  path(back, "la-dash", line([P(-20, 58, 0), P(88, 58, 0)]));
  const who = pawn(front);
  return {
    otto: { x: 152, y: 222, scale: 0.8 },
    rest: 2.4,
    tick({ t }) {
      const k = (t % 6.4) / 6.4;
      const p = P(lerp(-14, 92, part(k, 0.05, 0.85)), 58, Math.abs(Math.sin(k * 44)) * 4 * (k < 0.8 ? 1 : 0));
      who.set(p, { size: 1.15, o: Math.min(part(k, 0, 0.08), 1 - part(k, 0.78, 0.92)) });
      return { look: k < 0.92 ? [p[0], p[1] - 20] : null, mood: "worried" };
    },
  };
};

export const SCENES = { chart, people, channels, feed, coins, waiting, search, quiet, unplugged: cable(true), plug: cable(false), site, goal, team, hello, won, bye };
export type SceneKind = keyof typeof SCENES;
