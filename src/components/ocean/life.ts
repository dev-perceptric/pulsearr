import { clamp, open, r2, type Vec2 } from "../../lib/hairline/iso.ts";
import { spring, stepS } from "../../lib/hairline/motion.ts";
import { mk } from "../../lib/hairline/stage.ts";
import { smooth } from "../otto/rig.ts";
import { dice, near, put, type Living, type Moment } from "./reef.ts";

// Who lives in the sea around Otto. Everyone swims with a wave that runs down their own body, and gives way to the pointer.

/** Where something swims: the sea's width and the depth it keeps to. */
type Lane = { w: number; y: number };
const n2 = (p: Vec2) => `${r2(p[0])} ${r2(p[1])}`;
/** A value from a short list of numbers, eased between them. */
const along = (list: readonly number[], t: number) => {
  const k = clamp(t, 0, 1) * (list.length - 1);
  const i = Math.min(list.length - 2, Math.floor(k));
  const u = k - i;
  return list[i]! + (list[i + 1]! - list[i]!) * u * u * (3 - 2 * u);
};

/* ---------- the whale ---------- */

const WHALE = { long: 300, back: [2, 24, 34, 38, 38, 34, 27, 19, 12, 7, 5], belly: [2, 26, 40, 45, 42, 34, 24, 15, 9, 6, 5] };
/** Far away and slow: a whale crosses behind everything. */
export function whale(parent: Element, { w, y }: Lane, size = 1): Living {
  const g = mk("g", { class: "sea-whale" }, parent);
  const farFin = mk("path", { class: "sea-far-fin" }, g);
  const fluke = mk("path", { d: "M8 0C-6-8-22-26-40-24-37-10-28-3-24 0-28 5-34 12-33 22-18 19-4 9 8 0Z" }, g);
  const body = mk("path", {}, g);
  const pale = mk("path", { class: "sea-belly" }, g);
  const lines = mk("path", { class: "sea-crease" }, g);
  const eye = mk("circle", { class: "sea-eye", r: 2.6 }, g);
  const fin = mk("path", { d: "M-9-4C-4-8 8-6 9 0 6 26-10 52-34 62-32 38-20 16-9-4Z" }, g);
  const span = w + 520;
  return ({ t }) => {
    const beat = t * 1.05;
    const at = (s: number, off: number): Vec2 => {
      const swing = (u: number) => Math.sin(beat - u * 2.6) * 26 * u * u - 5 * Math.sin(beat);
      const slope = (swing(s + 0.02) - swing(s - 0.02)) / (0.04 * WHALE.long);
      return [(0.4 - s) * WHALE.long + off * slope, swing(s) + off];
    };
    const top: Vec2[] = [];
    const low: Vec2[] = [];
    const mid: Vec2[] = [];
    for (let i = 0; i <= 20; i++) {
      const s = i / 20;
      top.push(at(s, -along(WHALE.back, s)));
      low.push(at(s, along(WHALE.belly, s)));
      // Where the pale throat starts: from the mouth, down to nothing by the tail.
      mid.push(at(s, along([2, 6, 13, 16, 17, 20, 18, 13, 9, 6, 5], s)));
    }
    const nose = at(-0.012, 2);
    body.setAttribute("d", `${smooth([nose, ...top, ...low.reverse(), nose])}Z`);
    low.reverse();
    pale.setAttribute("d", `${smooth([nose, ...mid.slice(0, 15), ...low.slice(0, 15).reverse(), nose])}Z`);
    const groove = (k: number, to: number) => open(Array.from({ length: 12 }, (_, i) => at(0.035 + (i / 11) * to, along([2, 6, 13, 16, 17, 20, 18, 13, 9, 6, 5], 0.035 + (i / 11) * to) * (1 - k) + along(WHALE.belly, 0.035 + (i / 11) * to) * k)));
    const smile = open(Array.from({ length: 9 }, (_, i) => at((i / 8) * 0.2, along([2, 6, 13, 16, 17, 20, 18, 13, 9, 6, 5], (i / 8) * 0.2) - 1)));
    lines.setAttribute("d", [0.25, 0.45, 0.64, 0.82].map((k, i) => groove(k, 0.42 - i * 0.03)).join("") + smile);
    const e = at(0.215, 6);
    eye.setAttribute("cx", String(r2(e[0])));
    eye.setAttribute("cy", String(r2(e[1])));
    const end = at(1, 0);
    const before = at(0.93, 0);
    put(fluke, end, (Math.atan2(before[1] - end[1], before[0] - end[0]) * 180) / Math.PI + Math.cos(beat - 2.6) * 14);
    put(fin, at(0.31, 26), Math.sin(beat * 0.8 + 1) * 13 - 6);
    put(farFin, at(0.27, 30), Math.sin(beat * 0.8 + 0.6) * 11 - 34, 0.72);
    farFin.setAttribute("d", fin.getAttribute("d")!);
    // Already on its way across when the page opens.
    const x = ((t * 15 + span * 0.36) % span) - 230;
    put(g, [x, y + Math.sin(t * 0.3) * 12], Math.cos(t * 0.3) * -2.4, size);
  };
}

/* ---------- a school ---------- */

/** A school that turns together, opens round the pointer and closes behind it. */
export function school(parent: Element, count: number, path: (t: number) => Vec2, size: number, seed: number): Living {
  const g = mk("g", { class: "sea-school" }, parent);
  const roll = dice(seed);
  const fish = Array.from({ length: count }, (_, i) => {
    // Seats fill a long lens shape, the leaders in front.
    const u = i / Math.max(1, count - 1);
    const r = Math.sqrt(roll());
    const a = roll() * Math.PI * 2;
    return { seat: [(0.5 - u) * 230 * size + Math.cos(a) * r * 20, ((i * 0.618) % 1 - 0.5) * (36 + 104 * Math.sin(Math.PI * u)) * size] as Vec2, p: null as Vec2 | null, v: [0, 0] as Vec2, turn: 0, k: size * (0.8 + roll() * 0.45), beat: roll() * 6, el: mk("path", {}, g), eye: mk("circle", { class: "sea-eye", r: 1.1 }, g) };
  });
  return ({ dt, t, ptr }) => {
    for (const f of fish) {
      const lead = path(t);
      const next = path(t + 0.1);
      const way = Math.atan2(next[1] - lead[1], next[0] - lead[0]);
      const [c, s] = [Math.cos(way), Math.sin(way)];
      const wob = Math.sin(t * 1.4 + f.beat) * 5;
      const to: Vec2 = [lead[0] + f.seat[0] * c - (f.seat[1] + wob) * s, lead[1] + f.seat[0] * s + (f.seat[1] + wob) * c];
      if (!f.p) {
        f.p = to;
        f.turn = way;
      }
      const flee = near(ptr, f.p, 105);
      let ax = (to[0] - f.p[0]) * 5 - f.v[0] * 2.6 + ((next[0] - lead[0]) / 0.1) * 2.6;
      let ay = (to[1] - f.p[1]) * 5 - f.v[1] * 2.6 + ((next[1] - lead[1]) / 0.1) * 2.6;
      if (ptr && flee > 0) {
        const d = Math.max(1, Math.hypot(f.p[0] - ptr[0], f.p[1] - ptr[1]));
        ax += ((f.p[0] - ptr[0]) / d) * flee * 1900;
        ay += ((f.p[1] - ptr[1]) / d) * flee * 1900;
      }
      f.v = [f.v[0] + ax * dt, f.v[1] + ay * dt];
      f.p = [f.p[0] + f.v[0] * dt, f.p[1] + f.v[1] * dt];
      const speed = Math.hypot(f.v[0], f.v[1]);
      if (speed > 4) {
        // They turn the short way round, and never at once.
        const off = Math.atan2(Math.sin(Math.atan2(f.v[1], f.v[0]) - f.turn), Math.cos(Math.atan2(f.v[1], f.v[0]) - f.turn));
        f.turn += off * Math.min(1, dt * 7);
      }
      f.beat += dt * (5 + speed * 0.05);
      const w = Math.sin(f.beat) * 2.6;
      f.el.setAttribute("d", `M12 0C7-5.2-1-5-7 ${r2(-1 + w * 0.3)}L-14 ${r2(-5 + w)}Q-11.6 ${r2(w)}-14 ${r2(5 + w)}L-7 ${r2(1 + w * 0.3)}C-1 5 7 5.2 12 0Z`);
      const flip = Math.cos(f.turn) < 0 ? -1 : 1;
      put(f.el, f.p, (f.turn * 180) / Math.PI, f.k, f.k * flip);
      f.eye.setAttribute("cx", String(r2(f.p[0] + Math.cos(f.turn) * 7.4 * f.k + Math.sin(f.turn) * 1.3 * f.k * flip)));
      f.eye.setAttribute("cy", String(r2(f.p[1] + Math.sin(f.turn) * 7.4 * f.k - Math.cos(f.turn) * 1.3 * f.k * flip)));
    }
  };
}

/* ---------- jellyfish ---------- */

/** A jellyfish: its bell squeezes, it rises, and its threads follow. */
export function jelly(parent: Element, home: Vec2, size: number, phase: number): Living {
  const g = mk("g", { class: "sea-jelly" }, parent);
  const threads = mk("path", { class: "sea-thread" }, g);
  const arms = mk("path", { class: "sea-frill" }, g);
  const bell = mk("path", { class: "sea-bell" }, g);
  const inner = mk("path", { class: "sea-crease" }, g);
  const drift = { x: spring(0, { k: 14, c: 5 }), y: spring(0, { k: 14, c: 5 }) };
  return ({ dt, t, ptr }) => {
    const beat = t * 1.7 + phase;
    // A quick squeeze and a slow opening.
    const squeeze = Math.pow(0.5 + 0.5 * Math.sin(beat), 2.4);
    const flee = near(ptr, home, 130);
    drift.x.t = ptr ? Math.sign(home[0] - ptr[0]) * flee * 46 : 0;
    drift.y.t = -flee * 26;
    stepS(drift.x, dt);
    stepS(drift.y, dt);
    const w = 40 * (1 - 0.2 * squeeze);
    const h = 40 * (1 + 0.16 * squeeze);
    const hem = (u: number): Vec2 => [u * w, 4 + 5 * (1 - u * u) + 2 * squeeze];
    let rim = "";
    for (let i = 7; i >= 0; i--) {
      const [a, b] = [hem((i + 1) / 4 - 1), hem(i / 4 - 1)];
      rim += `Q${n2([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6])} ${n2(b)}`;
    }
    bell.setAttribute("d", `M${n2(hem(-1))}C${n2([-w * 1.06, -h * 0.62])} ${n2([-w * 0.62, -h])} 0 ${r2(-h)}C${n2([w * 0.62, -h])} ${n2([w * 1.06, -h * 0.62])} ${n2(hem(1))}${rim}Z`);
    inner.setAttribute("d", [-0.62, -0.24, 0.24, 0.62].map((u) => `M${n2([u * w * 0.3, -h * 0.86])}Q${n2([u * w * 1.05, -h * 0.5])} ${n2(hem(u))}`).join("") + `M${n2([-w * 0.42, -h * 0.5])}Q0 ${r2(-h * 0.2)} ${n2([w * 0.42, -h * 0.5])}`);
    const hang = (u: number, long: number, wide: number, seed: number) =>
      Array.from({ length: 11 }, (_, i): Vec2 => {
        const k = i / 10;
        return [u * w * (1 - 0.25 * k) + Math.sin(beat * 0.8 - k * 4.4 + seed) * wide * k, 7 + 5 * (1 - u * u) + k * long * (1 + 0.1 * Math.sin(beat - 1.1))];
      });
    threads.setAttribute("d", [-0.86, -0.58, -0.3, 0.3, 0.58, 0.86].map((u, i) => smooth(hang(u, 92 + (i % 3) * 20, 10, i * 0.9))).join(""));
    arms.setAttribute("d", [-0.2, 0.02, 0.22].map((u, i) => {
      const line = hang(u, 66 + i * 9, 13, 2 + i);
      return smooth([...line.map((p, k): Vec2 => [p[0] - (5 - k * 0.42) - (k % 2) * 2, p[1]]), ...line.map((p, k): Vec2 => [p[0] + (5 - k * 0.42) + (k % 2) * 2, p[1]]).reverse()]) + "Z";
    }).join(""));
    put(g, [home[0] + Math.sin(t * 0.23 + phase) * 26 + drift.x.x, home[1] + Math.sin(t * 0.31 + phase * 2) * 30 - Math.sin(beat - 0.9) * 5 + drift.y.x], Math.sin(t * 0.4 + phase) * 7 + drift.x.x * 0.2, size);
  };
}

/* ---------- a turtle ---------- */

/** A turtle that rows across with its long front flippers. */
export function turtle(parent: Element, { w, y }: Lane, size = 1): Living {
  const g = mk("g", { class: "sea-turtle" }, parent);
  const flipper = "M-7-5C4-9 14-2 13 6 8 32-8 58-34 70-38 58-26 28-7-5Z";
  const paddle = "M4-5C-10-8-26-2-36 10-26 15-6 12 5 5Z";
  const farFlip = mk("path", { class: "sea-back", d: flipper }, g);
  const farPad = mk("path", { class: "sea-back", d: paddle }, g);
  const tail = mk("path", { class: "sea-skin", d: "M-48 8C-58 9-64 13-68 18-60 19-50 17-44 13Z" }, g);
  const head = mk("g", {}, g);
  mk("path", { class: "sea-skin", d: "M-12-8C-2-10 6-18 19-18 32-17 38-9 37-3 35 5 24 9 14 8 4 8-6 12-14 12Z" }, head);
  mk("path", { class: "sea-crease", d: "M37-3C31-1 27-1 23-3M12-16C10-10 13-6 18-7M4-10C3-4 6 0 11 1M-3-6C-4 0-1 5 4 6" }, head);
  mk("circle", { class: "sea-eye", cx: 26, cy: -9, r: 2.5 }, head);
  mk("path", { class: "sea-under", d: "M-50 6C-30 26 26 26 50 5L46 0-46 2Z" }, g);
  mk("path", { class: "sea-shell", d: "M-54 8C-50-20-20-40 8-38 34-36 52-16 53 4 34 14-34 16-54 8Z" }, g);
  // The plates of its shell: a row down the middle, ribs to the rim, and the rim.
  mk("path", { class: "sea-crease", d: "M-51 3C-32 10 32 8 52-2M-31-17-17-9-1-10 16-11 30-7 42-19M-17-9-24 6M-1-10-3 7M16-11 17 6M30-7 35 3M-31-17-20-28M-17-9-10-27 6-26 16-11M6-26 9-38M-10-27-12-34M30-7 24-27 6-26" }, g);
  const pad = mk("path", { class: "sea-skin", d: paddle }, g);
  const flip = mk("path", { class: "sea-skin", d: flipper }, g);
  const span = w + 360;
  const dodge = spring(0, { k: 16, c: 6 });
  let x = 0;
  return ({ dt, t, ptr }) => {
    const beat = t * 1.5;
    // Down fast, back slowly, as if it flew.
    const row = Math.sin(beat + 0.5 * Math.sin(beat));
    x = w + 120 - ((t * 24 + span * 0.2) % span);
    dodge.t = ptr ? near(ptr, [x, y], 150) * (ptr[1] > y ? -60 : 60) : 0;
    stepS(dodge, dt);
    put(flip, [28, 4], row * 40 + 16);
    put(farFlip, [34, -2], row * 38 - 4, 0.8);
    put(pad, [-36, 8], Math.sin(beat + 1.2) * 16 - 4);
    put(farPad, [-32, 4], Math.sin(beat + 0.4) * 16 + 8, 0.8);
    put(tail, [0, 0], Math.sin(beat) * 2);
    put(head, [52, -4], Math.sin(beat - 0.6) * 5 + Math.sin(t * 0.37) * 6);
    // It faces the way it goes: to the left.
    put(g, [x, y + dodge.x + Math.sin(t * 0.42) * 22 - row * 5], Math.cos(t * 0.42) * -5 + row * 2, -size, size);
  };
}

/* ---------- a crab ---------- */

/** A small crab on the sand. It walks sideways, waves a claw now and then, and hurries off when the pointer comes close. */
export function crab(parent: Element, at: Vec2, room: number, size: number): Living {
  const g = mk("g", { class: "sea-crab" }, parent);
  const legs = mk("path", { class: "sea-leg" }, g);
  const claw = "M0 0C-3-7-12-10-17-19-18-27-12-32-7-31L-8-23-2-29C4-24 5-10 0 0Z";
  const claws = [-1, 1].map(() => mk("path", { class: "sea-star", d: claw }, g));
  const stalks = mk("path", { class: "sea-leg" }, g);
  mk("path", { class: "sea-star", d: "M-24-9C-22-20-11-24 0-24 11-24 22-20 24-9 20 0 9 3 0 3-9 3-20 0-24-9Z" }, g);
  mk("path", { class: "sea-pit", d: "M-11-15a2 2 0 1 0 .1 0M10-17a1.6 1.6 0 1 0 .1 0M1-19a1.3 1.3 0 1 0 .1 0" }, g);
  mk("path", { class: "sea-crease", d: "M-7-5Q0-1 7-5" }, g);
  const eyes = [-1, 1].map(() => ({ white: mk("circle", { class: "sea-white", r: 4.4 }, g), dot: mk("circle", { class: "sea-eye", r: 2.4 }, g) }));
  const x = spring(0, { k: 9, c: 6 });
  let walked = 0;
  return ({ dt, t, ptr }) => {
    const here: Vec2 = [at[0] + x.x, at[1] - 10];
    const scare = near(ptr, here, 90);
    // Walks, stops, walks back.
    const stroll = clamp(Math.sin(t * 0.36) * 1.9, -1, 1) * room * 0.6;
    x.t = scare > 0 && ptr ? clamp(x.x + Math.sign(here[0] - ptr[0]) * 90, -room, room) : stroll;
    stepS(x, dt);
    walked += Math.abs(x.v) * dt * 0.34;
    let d = "";
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const lift = Math.max(0, Math.sin(walked + i * 2.1 + (side > 0 ? 1 : 0))) * 4;
        const reach = 34 - i * 5;
        d += `M${side * (18 - i * 5)} ${-6 + i * 2}L${r2(side * (reach - 6))} ${r2(-13 + i * 5 - lift)}L${r2(side * reach)} ${r2(3 + i * 3 - lift)}`;
      }
    legs.setAttribute("d", d);
    const wave = Math.max(0, Math.sin(t * 0.8)) ** 6;
    claws.forEach((c, i) => {
      const side = i ? 1 : -1;
      put(c, [side * 21, -13], side * (24 - scare * 26 - (i ? wave * (30 + Math.sin(t * 11) * 16) : 0)), side < 0 ? 0.86 : -1, side < 0 ? 0.86 : 1);
    });
    const bob = Math.sin(t * 1.7) * 0.8 - scare * 3;
    stalks.setAttribute("d", `M-7-22L-8 ${r2(-32 - bob)}M7-22L8 ${r2(-32 - bob)}`);
    const look = ptr ? Math.atan2(ptr[1] - here[1], ptr[0] - here[0]) : Math.sin(t * 0.5) - Math.PI / 2;
    eyes.forEach((e, i) => {
      const [ex, ey] = [i ? 8 : -8, -34 - bob];
      e.white.setAttribute("cx", String(ex));
      e.white.setAttribute("cy", String(r2(ey)));
      e.dot.setAttribute("cx", String(r2(ex + Math.cos(look) * 1.6)));
      e.dot.setAttribute("cy", String(r2(ey + Math.sin(look) * 1.6)));
    });
    put(g, [at[0] + x.x, at[1] + Math.abs(Math.sin(walked)) * -1.5], clamp(x.v * 0.06, -6, 6), size);
  };
}

/* ---------- bubbles ---------- */

/** Bubbles from wherever one is asked for. They wobble up, grow a little, and open on the surface. */
export function bubbles(parent: Element, surface: (x: number, t: number) => number, most = 34) {
  const all = Array.from({ length: most }, () => ({ g: mk("g", { opacity: 0 }, parent), p: [0, 0] as Vec2, r: 0, age: -1, seed: 0, pop: 0 }));
  for (const b of all) {
    mk("circle", { class: "sea-bubble", r: 10 }, b.g);
    mk("path", { class: "sea-shine", d: "M-6-2A6.4 6.4 0 0 1-1-6.3" }, b.g);
  }
  let next = 0;
  return {
    add(p: Vec2, r = 0) {
      const b = all[next++ % most]!;
      b.seed = (next * 2.399) % 6.28;
      b.p = p;
      b.r = r || 3 + ((next * 0.618) % 1) * 5.5;
      b.age = 0;
      b.pop = 0;
    },
    tick({ dt, t, ptr }: Moment) {
      for (const b of all) {
        if (b.age < 0) continue;
        b.age += dt;
        const push = ptr ? near(ptr, b.p, 70) * Math.sign(b.p[0] - ptr[0]) * 60 : 0;
        b.p = [b.p[0] + (Math.sin(b.age * 3 + b.seed) * 14 + push) * dt, b.p[1] - (34 + b.r * 6) * Math.min(1, b.age * 2.4) * dt];
        if (!b.pop && b.p[1] < surface(b.p[0], t) + b.r) b.pop = 0.001;
        if (b.pop) b.pop += dt * 5;
        const size = (b.r / 10) * Math.min(1, b.age * 5) * (1 + b.age * 0.03 + b.pop * 0.6);
        put(b.g, b.p, 0, size * (1 + 0.07 * Math.sin(b.age * 7)), size * (1 - 0.07 * Math.sin(b.age * 7)));
        b.g.setAttribute("opacity", String(r2(clamp(1 - b.pop, 0, 1))));
        if (b.pop >= 1) b.age = -1;
      }
    },
  };
}
