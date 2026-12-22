import { clamp, r2, type Vec2 } from "../../lib/hairline/iso.ts";
import { reducedMotion, spring, stepS, type Spring } from "../../lib/hairline/motion.ts";
import { mk } from "../../lib/hairline/stage.ts";

// Otto himself, drawn on Hairline's springs (docs/brand.md, "Otto"). His head is a ball that turns, so his eyes, cheeks
// and hearts move round it; each of his eight arms is a tentacle that bends along its length and still ends exactly
// where it reaches. Everything he does is a target on a spring, so any move can change halfway and stay smooth.
//
// His own units: 0,0 is the floor under his middle, up is negative, and his head is 132 across.

export type Mood = "calm" | "wave" | "cheer" | "worried" | "sleep" | "look";

/* ---------- the arms ---------- */

const SEGMENTS = 18;
export type Shape = { bend: number; curl: number; amp: number; phase: number };

/**
 * The middle line of an arm from `root` to `tip`: a run of short steps whose angle turns with `bend`, tightens near the
 * end with `curl` and sways by `amp`, then the whole run is turned and stretched so it lands on the tip.
 */
export function spine(root: Vec2, tip: Vec2, s: Shape, n = SEGMENTS): Vec2[] {
  const run: Vec2[] = [[0, 0]];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const end = Math.max(0, (t - 0.55) / 0.45);
    const a = s.bend * (t - 0.5) + s.curl * end * end + s.amp * Math.sin(t * 5.2 - s.phase) * t;
    const [x, y] = run[i]!;
    run.push([x + Math.cos(a) / n, y + Math.sin(a) / n]);
  }
  const [ex, ey] = run[n]!;
  const [dx, dy] = [tip[0] - root[0], tip[1] - root[1]];
  const k = Math.hypot(dx, dy) / Math.max(0.05, Math.hypot(ex, ey));
  const turn = Math.atan2(dy, dx) - Math.atan2(ey, ex);
  const [c, d] = [Math.cos(turn) * k, Math.sin(turn) * k];
  return run.map(([x, y]) => [root[0] + x * c - y * d, root[1] + x * d + y * c]);
}

/** Half the arm's thickness along it: thick at the body, a small round end. */
export const thickness = (t: number) => 2.9 + 9.2 * Math.pow(1 - t, 0.85);

/** Both edges of an arm and its round end, as one open outline from one side of the root to the other. */
export function outline(line: readonly Vec2[], wide = 1): Vec2[] {
  const n = line.length - 1;
  const left: Vec2[] = [];
  const right: Vec2[] = [];
  let end = 0;
  for (let i = 0; i <= n; i++) {
    const a = line[Math.max(0, i - 1)]!;
    const b = line[Math.min(n, i + 1)]!;
    const at = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const w = thickness(i / n) * wide;
    const p = line[i]!;
    left.push([p[0] + Math.sin(at) * w, p[1] - Math.cos(at) * w]);
    right.push([p[0] - Math.sin(at) * w, p[1] + Math.cos(at) * w]);
    end = at;
  }
  const tip = line[n]!;
  const w = thickness(1) * wide;
  const cap = [-0.6, 0, 0.6].map((a): Vec2 => [tip[0] + Math.cos(end + a) * w * 1.15, tip[1] + Math.sin(end + a) * w * 1.15]);
  return [...left, ...cap, ...right.reverse()];
}

/** A smooth open path through points: each one bends the line between its neighbours' middles. */
export function smooth(pts: readonly Vec2[]): string {
  if (pts.length < 3) return "";
  let d = `M${r2(pts[0]![0])} ${r2(pts[0]![1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]!;
    const q = pts[i + 1]!;
    d += `Q${r2(p[0])} ${r2(p[1])} ${r2((p[0] + q[0]) / 2)} ${r2((p[1] + q[1]) / 2)}`;
  }
  const z = pts[pts.length - 1]!;
  return `${d}L${r2(z[0])} ${r2(z[1])}`;
}

/* ---------- the head ---------- */

const R = 66;
/** A point on the ball of his head, given as angles round and up from the middle of his face, once he has turned. `z`
 *  is how much it faces us: below 0 it's round the back. */
export function onHead(lon: number, lat: number, yaw: number, pitch: number): { x: number; y: number; z: number } {
  const b = lat + pitch;
  const a = lon + yaw;
  return { x: R * Math.cos(b) * Math.sin(a), y: -R - R * Math.sin(b), z: Math.cos(b) * Math.cos(a) };
}

const HEAD: Vec2[] = [
  [0, -132], [46, -132], [68, -98], [66, -60],
  [65, -24], [40, 0], [0, 0],
  [-40, 0], [-65, -24], [-66, -60],
  [-68, -98], [-46, -132], [0, -132],
];
export const HEART = "M0-4C-2-11-11-10-10-3-9 3-3 6 0 9 3 6 9 3 10-3 11-10 2-11 0-4Z";
const HEARTS: [number, number, number][] = [[0.36, 0.98, 0.8], [0.77, 0.77, 1], [0.98, 0.44, 0.7]];

/* ---------- the rig ---------- */

/** One arm's rest: where it leaves the body, where its end lies, and how it bends. `side` is -1 left, 1 right. */
type Rest = { root: Vec2; tip: Vec2; bend: number; curl: number; sway: number };
// Back to front: the outer pair, the pair that does things, the middle pair, the front pair.
const RESTS: Rest[] = [
  { root: [40, -18], tip: [92, 2], bend: 1.5, curl: -2.6, sway: 0.1 },
  { root: [48, -34], tip: [98, -26], bend: 2, curl: -3.4, sway: 0.16 },
  { root: [27, -10], tip: [64, 21], bend: 1.3, curl: -2.4, sway: 0.1 },
  { root: [10, -8], tip: [25, 31], bend: 0.8, curl: -2.2, sway: 0.08 },
];
const HAND = 1;

type Arm = { side: 1 | -1; rest: Rest; x: Spring; y: Spring; bend: Spring; curl: Spring; path: SVGPathElement; cups: SVGCircleElement[]; phase: number };

const soft = { k: 70, c: 11, eps: 0.02 };
const quick = { k: 190, c: 20, eps: 0.02 };

export type OttoOptions = {
  /** Where the floor under him is, in the drawing's units, and his size. */
  x: number;
  y: number;
  scale: number;
  /** Only his head, for small sizes. */
  face?: boolean;
};

/** What a scene asks of him this frame. Anything left out goes back to what his mood does. */
export type Ask = {
  /** Where to look, in the drawing's units. */
  look?: Vec2 | null;
  /** Where his left and right hands reach, in the drawing's units. */
  left?: Vec2 | null;
  right?: Vec2 | null;
  mood?: Mood;
  /** A jump: how far off the floor. */
  up?: number;
};

export type Otto = {
  g: SVGGElement;
  mood(m: Mood): void;
  /** Squeezes him for a moment, as when something lands or he's pressed. */
  bounce(hard?: number): void;
  /** Blinks now. The small face sleeps between looks, so its blinks come from outside. */
  blink(): void;
  tick(dt: number, t: number, ask?: Ask): boolean;
};

let heads = 0;
export function otto(parent: Element, o: OttoOptions): Otto {
  const g = mk("g", {}, parent);
  const arms: Arm[] = [];
  if (!o.face)
    for (const [i, rest] of RESTS.entries())
      for (const side of [-1, 1] as const) {
        const path = mk("path", { class: "la-ink" }, g);
        const cups = i === HAND ? [0, 1, 2, 3, 4].map(() => mk("circle", { class: "la-cup" }, g)) : [];
        arms.push({ side, rest, path, cups, phase: i * 1.7 + (side > 0 ? 0.9 : 0), x: spring(rest.tip[0] * side, soft), y: spring(rest.tip[1], soft), bend: spring(rest.bend * side, soft), curl: spring(rest.curl * side, soft) });
      }
  const skull = mk("path", { class: "la-ink" }, g);
  const id = `otto-head-${++heads}`;
  const edge = mk("path", {}, mk("clipPath", { id }, g));
  const skin = mk("g", { "clip-path": `url(#${id})` }, g);
  const hearts = HEARTS.map(() => mk("path", { class: "la-heart", d: HEART }, skin));
  const cheeks = [0, 1].map(() => mk("ellipse", { class: "la-cheek" }, skin));
  const eyes = [0, 1].map(() => ({ ball: mk("ellipse", { class: "la-eye" }, g), shine: mk("ellipse", { class: "la-shine" }, g), line: mk("path", { class: "la-face" }, g), brow: mk("path", { class: "la-face" }, g) }));
  const mouth = mk("path", { class: "la-face" }, g);

  const s = {
    yaw: spring(0, { k: 80, c: 14, eps: 0.002 }), pitch: spring(0, { k: 80, c: 14, eps: 0.002 }),
    lean: spring(0, { k: 90, c: 9, eps: 0.02 }), squash: spring(0, { k: 210, c: 13, eps: 0.002 }), up: spring(0, { k: 160, c: 15, eps: 0.05 }),
    open: spring(1, { k: 420, c: 34, eps: 0.01 }), smile: spring(9, quick), wide: spring(11, quick), brow: spring(0, quick),
  };
  let mood: Mood = "calm";
  /** The eyes on screen; they change behind a blink. */
  let eye: "open" | "happy" | "shut" = "open";
  let blink = 2.2;
  let closing = false;
  let last = "";

  const eyeOf = (m: Mood) => (m === "cheer" ? "happy" : m === "sleep" ? "shut" : "open");
  const mine = (p: Vec2): Vec2 => [(p[0] - o.x) / o.scale, (p[1] - o.y) / o.scale];

  function draw() {
    const { yaw, pitch, lean, squash, up } = s;
    const [sx, sy] = [1 + squash.x * 0.5, 1 - squash.x];
    // From his units to the drawing's, with the squeeze, the lean (more at the top than at the bottom) and the jump.
    const at = (x: number, y: number): Vec2 => {
      const h = clamp(-y / 132, 0, 1.2);
      return [o.x + o.scale * (x * sx + lean.x * h * h), o.y + o.scale * (y * sy - 12 - up.x)];
    };
    const free = (x: number, y: number): Vec2 => [o.x + o.scale * x, o.y + o.scale * y];
    const p = HEAD.map(([x, y]) => at(x, y));
    const n = (v: Vec2) => `${r2(v[0])} ${r2(v[1])}`;
    let d = `M${n(p[0]!)}`;
    for (let i = 1; i < p.length; i += 3) d += `C${n(p[i]!)} ${n(p[i + 1]!)} ${n(p[i + 2]!)}`;
    // A frame that would draw the same thing writes nothing.
    const key = `${d}${eye}${r2(s.open.x)}${r2(s.smile.x)}${r2(yaw.x * 40)}${r2(pitch.x * 40)}${arms.map((a) => `${r2(a.x.x)}${r2(a.y.x)}${r2(a.phase)}`).join()}`;
    if (key === last) return;
    last = key;
    skull.setAttribute("d", `${d}Z`);
    edge.setAttribute("d", `${d}Z`);

    for (const a of arms) {
      const root = at(a.rest.root[0] * a.side, a.rest.root[1]);
      const line = spine(root, free(a.x.x, a.y.x), { bend: a.bend.x, curl: a.curl.x, amp: a.rest.sway * a.side, phase: a.phase });
      a.path.setAttribute("d", smooth(outline(line, o.scale)));
      a.cups.forEach((c, i) => {
        const t = 0.42 + i * 0.12;
        const k = Math.round(t * SEGMENTS);
        const [q, r] = [line[k]!, line[k + 1]!];
        const dir = Math.atan2(r[1] - q[1], r[0] - q[0]);
        const w = thickness(t) * o.scale;
        const under = a.side * Math.sign(a.bend.x || 1) * Math.sign(a.side);
        c.setAttribute("cx", String(r2(q[0] - Math.sin(dir) * w * 0.42 * under)));
        c.setAttribute("cy", String(r2(q[1] + Math.cos(dir) * w * 0.42 * under)));
        c.setAttribute("r", String(r2(w * 0.27)));
      });
    }

    const spot = (lon: number, lat: number) => {
      const q = onHead(lon, lat, yaw.x, pitch.x);
      return { p: at(q.x, q.y), z: q.z };
    };
    hearts.forEach((h, i) => {
      const [lon, lat, size] = HEARTS[i]!;
      const q = spot(lon, lat);
      const round = clamp(Math.cos(lon + yaw.x), 0.15, 1);
      h.setAttribute("transform", `translate(${n(q.p)})rotate(${r2(lon * 24)})scale(${r2(size * o.scale * (0.45 + 0.55 * round))} ${r2(size * o.scale)})`);
      h.setAttribute("opacity", q.z > 0.02 ? "1" : "0");
    });
    [-1, 1].forEach((side, i) => {
      const e = eyes[i]!;
      const q = spot(0.34 * side, -0.12);
      const flat = clamp(Math.cos(0.34 * side + yaw.x), 0.3, 1);
      const k = o.scale;
      const shut = eye !== "open" || s.open.x < 0.14;
      e.ball.setAttribute("cx", String(r2(q.p[0])));
      e.ball.setAttribute("cy", String(r2(q.p[1])));
      e.ball.setAttribute("rx", String(r2(7.4 * k * flat)));
      e.ball.setAttribute("ry", String(r2(Math.max(0.4, 9.4 * k * s.open.x))));
      e.shine.setAttribute("cx", String(r2(q.p[0] + (2.4 - yaw.x * 3) * k)));
      e.shine.setAttribute("cy", String(r2(q.p[1] - 3.6 * k * s.open.x)));
      e.shine.setAttribute("rx", String(r2(2.6 * k * flat)));
      e.shine.setAttribute("ry", String(r2(2.6 * k * clamp(s.open.x, 0, 1))));
      e.ball.setAttribute("opacity", shut ? "0" : "1");
      e.shine.setAttribute("opacity", shut ? "0" : "1");
      const w = 9.5 * k * flat;
      // Happy eyes arch up, sleeping ones hang down, and a blink is nearly flat.
      const arch = (eye === "happy" ? -11 : eye === "shut" ? 6 : 2.5) * k;
      e.line.setAttribute("d", `M${r2(q.p[0] - w)} ${r2(q.p[1] - (eye === "happy" ? -3 * k : 0))}q${r2(w)} ${r2(arch * 1.4)} ${r2(w * 2)} 0`);
      e.line.setAttribute("opacity", shut ? "1" : "0");
      const b = spot(0.36 * side, 0.2);
      e.brow.setAttribute("d", `M${r2(b.p[0] - 8 * k)} ${r2(b.p[1] + 3 * k * (side < 0 ? 1 : -1))}L${r2(b.p[0] + 8 * k)} ${r2(b.p[1] - 3 * k * (side < 0 ? 1 : -1))}`);
      e.brow.setAttribute("opacity", String(r2(clamp(s.brow.x, 0, 1))));
      const c = spot(0.76 * side, -0.4);
      const cheek = cheeks[i]!;
      cheek.setAttribute("cx", String(r2(c.p[0])));
      cheek.setAttribute("cy", String(r2(c.p[1])));
      cheek.setAttribute("rx", String(r2(9 * k * clamp(Math.cos(0.76 * side + yaw.x), 0.12, 1))));
      cheek.setAttribute("ry", String(r2(5.2 * k)));
      cheek.setAttribute("opacity", c.z > 0 ? "0.6" : "0");
    });
    const m = spot(0, -0.4);
    const mw = s.wide.x * o.scale;
    const md = s.smile.x * o.scale;
    mouth.setAttribute("d", `M${r2(m.p[0] - mw)} ${r2(m.p[1] - md * 0.25)}c${r2(mw * 0.35)} ${r2(md)} ${r2(mw * 1.65)} ${r2(md)} ${r2(mw * 2)} 0`);
  }

  function setMood(m: Mood) {
    if (m === mood) return;
    mood = m;
  }

  return {
    g,
    mood: setMood,
    blink: () => {
      closing = true;
    },
    bounce: (hard = 1) => {
      if (reducedMotion()) return;
      s.squash.v += 3.4 * hard;
      s.lean.v += (s.yaw.x >= 0 ? 60 : -60) * hard;
    },
    tick(dt, t, ask = {}) {
      if (ask.mood) setMood(ask.mood);
      const still = reducedMotion();
      const clock = still ? 0 : t;

      /* the head: it turns to what he looks at, and leans a little after it */
      const look = ask.look ? mine(ask.look) : null;
      const drift = mood === "sleep" || o.face ? 0 : Math.sin(clock * 0.55) * 0.09;
      s.yaw.t = look ? clamp(look[0] / 190, -1, 1) * 0.5 : mood === "worried" ? Math.sin(clock * 1.3) * 0.12 : drift;
      s.pitch.t = look ? clamp((-66 - look[1]) / 190, -1, 1) * 0.34 : mood === "sleep" ? -0.16 : mood === "worried" ? -0.08 : 0;
      s.lean.t = s.yaw.t * 14 + (mood === "sleep" ? 7 : 0);
      const breath = Math.sin(clock * (mood === "sleep" ? 1.2 : 2)) * (mood === "sleep" ? 0.03 : 0.014);
      const hop = mood === "cheer" && !still ? Math.max(0, Math.sin(clock * 5.2)) * 11 : 0;
      s.squash.t = (o.face ? 0 : breath) - hop * 0.004;
      s.up.t = (ask.up ?? 0) + (o.face ? 0 : hop);

      /* the face */
      s.smile.t = mood === "worried" ? -7 : mood === "cheer" ? 15 : mood === "sleep" ? 5 : mood === "look" ? 6 : 9;
      s.wide.t = mood === "cheer" ? 13 : mood === "worried" ? 9 : mood === "sleep" ? 6 : mood === "look" ? 7 : 11;
      s.brow.t = mood === "worried" ? 1 : 0;
      // New eyes come in behind a blink.
      if (eye !== eyeOf(mood)) closing = true;
      else if (!o.face && !still && eye === "open" && (blink -= dt) <= 0) {
        closing = true;
        // Sometimes twice, as people do.
        blink = Math.random() < 0.22 ? 0.3 : 2.4 + Math.random() * 3.2;
      }
      if (closing && (still || s.open.x < 0.08)) {
        closing = false;
        eye = eyeOf(mood);
      }
      s.open.t = closing ? -0.1 : 1;

      /* the arms */
      for (const a of arms) {
        const i = RESTS.indexOf(a.rest);
        let tip: Vec2 = [a.rest.tip[0] * a.side, a.rest.tip[1]];
        let [bend, curl] = [a.rest.bend, a.rest.curl];
        if (i === HAND) {
          const reach = a.side < 0 ? ask.left : ask.right;
          if (reach) {
            tip = mine(reach);
            // The arm bows upwards, less the further it reaches.
            [bend, curl] = [clamp(2 - Math.hypot(tip[0] - 48 * a.side, tip[1] + 34) / 90, 0.7, 1.7), -0.5];
          } else if (mood === "cheer") {
            tip = [a.side * (96 + Math.sin(clock * 10.4 + i) * 7), -122 + Math.cos(clock * 10.4) * 5];
            [bend, curl] = [-1.5, -1.5];
          } else if (mood === "wave" && a.side > 0) {
            // Three waves, then a rest with the arm still up.
            const beat = (clock % 3.4) / 3.4;
            const on = beat < 0.6 && !still ? Math.sin((beat / 0.6) * Math.PI) : 0;
            tip = [103 + Math.sin(clock * 10) * 15 * on, -106 + Math.abs(Math.sin(clock * 10)) * 5 * on];
            [bend, curl] = [-1.6, -1.6 + Math.sin(clock * 10 - 0.9) * 0.8 * on];
          } else if (mood === "worried") {
            tip = [a.side * 43, -46 + Math.sin(clock * 9 + i) * (still ? 0 : 0.9)];
            [bend, curl] = [3.3, 0.6];
          }
        }
        a.x.t = tip[0];
        a.y.t = tip[1];
        a.bend.t = bend * a.side;
        a.curl.t = curl * a.side;
        if (!still) a.phase += dt * (mood === "sleep" ? 0.9 : mood === "cheer" ? 5 : 1.9);
      }

      let moving = false;
      for (const x of Object.values(s)) moving = stepS(x, dt) || moving;
      for (const a of arms) for (const x of [a.x, a.y, a.bend, a.curl]) moving = stepS(x, dt) || moving;
      draw();
      // His whole body is always a little alive; the small face rests between looks and blinks.
      return !still && (!o.face || moving || closing);
    },
  };
}
