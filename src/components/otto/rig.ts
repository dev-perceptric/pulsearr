import { clamp, r2, type Vec2 } from "../../lib/hairline/iso.ts";
import { reducedMotion, spring, stepS, type Spring } from "../../lib/hairline/motion.ts";
import { mk } from "../../lib/hairline/stage.ts";

// Otto himself, drawn on Hairline's springs (docs/brand.md, "Otto"). His head is a ball that turns, so his eyes, cheeks,
// freckles and hearts move round it, and his eyes get there before his head does. Each of his eight arms is a tentacle
// that bends along its length and still ends exactly where it reaches: it drags behind a quick move, ripples when it
// rests, shows its suckers on the pale side underneath, and has skin stretched to the next one. Everything he does is a
// target on a spring, so any move can change halfway and stay smooth.
//
// His own units: 0,0 is the floor under his middle, up is negative, and his head is 132 across.

export type Mood = "calm" | "wave" | "cheer" | "worried" | "sleep" | "look";

/* ---------- the arms ---------- */

const SEGMENTS = 26;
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
    // Two ripples that never line up, so the sway doesn't repeat.
    const sway = Math.sin(t * 5.2 - s.phase) + 0.45 * Math.sin(t * 9.4 - s.phase * 1.62);
    const a = s.bend * (t - 0.5) + s.curl * end * end + s.amp * sway * t;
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
export const thickness = (t: number) => 2.1 + 11.2 * Math.pow(1 - t, 1.05);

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

/** The pale side of an arm: a strip from near its middle to near its edge, on one `side`. */
function belly(line: readonly Vec2[], side: number, wide: number): Vec2[] {
  const n = line.length - 1;
  const inner: Vec2[] = [];
  const outer: Vec2[] = [];
  for (let i = 0; i <= n; i++) {
    const [a, b, p] = [line[Math.max(0, i - 1)]!, line[Math.min(n, i + 1)]!, line[i]!];
    const at = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const w = thickness(i / n) * wide * side;
    const off = (k: number): Vec2 => [p[0] - Math.sin(at) * w * k, p[1] + Math.cos(at) * w * k];
    inner.push(off(0.12));
    outer.push(off(0.86));
  }
  return [...inner, ...outer.reverse()];
}
/** Suckers down that side, smaller and closer together towards the end, as one path of circles. */
function suckers(line: readonly Vec2[], side: number, wide: number): string {
  const n = line.length - 1;
  let d = "";
  for (let t = 0.26; t < 0.95; ) {
    const i = Math.min(n - 1, Math.floor(t * n));
    const [a, b] = [line[i]!, line[i + 1]!];
    const k = t * n - i;
    const at = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const w = thickness(t) * wide;
    const r = w * 0.29;
    const x = a[0] + (b[0] - a[0]) * k - Math.sin(at) * w * 0.48 * side;
    const y = a[1] + (b[1] - a[1]) * k + Math.cos(at) * w * 0.48 * side;
    d += `M${r2(x - r)} ${r2(y)}a${r2(r)} ${r2(r)} 0 1 0 ${r2(r * 2)} 0a${r2(r)} ${r2(r)} 0 1 0 ${r2(-r * 2)} 0`;
    t += 0.045 + 0.0062 * thickness(t);
  }
  return d;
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

// A full crown that narrows below the eyes, where the arms begin.
const HALF: Vec2[] = [[0, -141], [40, -141], [70, -116], [70, -78], [70, -54], [63, -38], [56, -23], [48, -7], [28, 0], [0, 0]];
const HEAD: Vec2[] = [...HALF, ...HALF.slice(0, -1).reverse().map(([x, y]): Vec2 => [-x, y])];
export const HEART = "M0-4C-2-11-11-10-10-3-9 3-3 6 0 9 3 6 9 3 10-3 11-10 2-11 0-4Z";
const HEARTS: [number, number, number][] = [[0.36, 0.98, 0.8], [0.77, 0.77, 1], [0.98, 0.44, 0.7]];
/** Freckles on the other side of his crown, and some round the back that show when he turns. */
const FRECKLES: [number, number, number][] = [[-0.62, 0.86, 5], [-0.95, 0.66, 3.4], [-0.38, 1.12, 2.8], [-1.06, 0.3, 4.2], [-0.72, 0.52, 2.2], [-1.45, 0.62, 5], [1.5, 0.7, 5], [1.75, 0.3, 4]];

/* ---------- the rig ---------- */

/** One arm's rest: where it leaves the body, where its end lies, and how it bends. `side` is -1 left, 1 right. */
type Rest = { root: Vec2; tip: Vec2; bend: number; curl: number; sway: number };
// Back to front: the outer pair, the pair that does things, the middle pair, the front pair.
const RESTS: Rest[] = [
  { root: [38, -18], tip: [97, 3], bend: 1.7, curl: -3.4, sway: 0.2 },
  { root: [44, -30], tip: [101, -27], bend: 2.1, curl: -4.2, sway: 0.26 },
  { root: [26, -12], tip: [68, 23], bend: 1.5, curl: -3.2, sway: 0.18 },
  { root: [10, -10], tip: [27, 34], bend: 1, curl: -3, sway: 0.15 },
];
const HAND = 1;
/** Round him from his raised hand to the front, for the skin between his arms. */
const ROUND = [HAND, 0, 2, 3];

type Arm = { side: 1 | -1; rest: Rest; x: Spring; y: Spring; bend: Spring; curl: Spring; path: SVGPathElement; pale: SVGPathElement; cups: SVGPathElement; phase: number; own: number };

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
  /** Swimming: how far he is from his place, in the drawing's units. His arms follow a moment later. */
  away?: Vec2;
  /** What his arms do in the water: 1 streams them behind him, -1 opens them wide, 0 lets them lie. */
  stream?: number;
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
  const web = o.face ? null : mk("path", { class: "la-web" }, g);
  const arms: Arm[] = [];
  if (!o.face)
    for (const [i, rest] of RESTS.entries())
      for (const side of [-1, 1] as const) {
        const path = mk("path", { class: "la-ink" }, g);
        const pale = mk("path", { class: "la-pale" }, g);
        const cups = mk("path", { class: "la-cup" }, g);
        const own = i * 1.7 + (side > 0 ? 0.9 : 0);
        arms.push({ side, rest, path, pale, cups, phase: own, own, x: spring(rest.tip[0] * side, soft), y: spring(rest.tip[1], soft), bend: spring(rest.bend * side, soft), curl: spring(rest.curl * side, soft) });
      }
  const skull = mk("path", { class: "la-ink" }, g);
  const id = `otto-head-${++heads}`;
  const edge = mk("path", {}, mk("clipPath", { id }, g));
  const skin = mk("g", { "clip-path": `url(#${id})` }, g);
  const shade = mk("path", { class: "la-pale", "fill-rule": "evenodd" }, skin);
  const freckles = o.face ? [] : FRECKLES.map(() => mk("ellipse", { class: "la-freckle" }, skin));
  const hearts = HEARTS.map(() => mk("path", { class: "la-heart", d: HEART }, skin));
  const cheeks = [0, 1].map(() => mk("ellipse", { class: "la-cheek" }, skin));
  const rim = mk("path", { class: "la-ink la-open" }, g);
  const eyes = [0, 1].map(() => ({ ball: mk("ellipse", { class: "la-eye" }, g), shine: mk("ellipse", { class: "la-shine" }, g), glint: mk("ellipse", { class: "la-shine" }, g), line: mk("path", { class: "la-face" }, g), brow: mk("path", { class: "la-face" }, g) }));
  const mouth = mk("path", { class: "la-face" }, g);

  const s = {
    yaw: spring(0, { k: 80, c: 14, eps: 0.002 }), pitch: spring(0, { k: 80, c: 14, eps: 0.002 }),
    lean: spring(0, { k: 90, c: 9, eps: 0.02 }), squash: spring(0, { k: 210, c: 13, eps: 0.002 }), up: spring(0, { k: 160, c: 15, eps: 0.05 }),
    // The eyes lead and the head follows. The crown fills with every breath.
    gazeX: spring(0, { k: 260, c: 26, eps: 0.002 }), gazeY: spring(0, { k: 260, c: 26, eps: 0.002 }), puff: spring(0, { k: 60, c: 9, eps: 0.002 }),
    awayX: spring(0, { k: 46, c: 12, eps: 0.02 }), awayY: spring(0, { k: 46, c: 12, eps: 0.02 }), gape: spring(0, { k: 240, c: 22, eps: 0.005 }),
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

  function draw(clock: number) {
    const { yaw, pitch, lean, squash, up } = s;
    const [sx, sy] = [1 + squash.x * 0.5, 1 - squash.x];
    // From his units to the drawing's, with the squeeze, the lean (more at the top than at the bottom) and the jump.
    const at = (x: number, y: number): Vec2 => {
      const h = clamp(-y / 132, 0, 1.2);
      const full = 1 + s.puff.x * h;
      return [o.x + s.awayX.x + o.scale * (x * sx * full + lean.x * h * h), o.y + s.awayY.x + o.scale * (y * sy * (1 + s.puff.x * 0.4) - 12 - up.x)];
    };
    const free = (x: number, y: number): Vec2 => [o.x + o.scale * x, o.y + o.scale * y];
    const p = HEAD.map(([x, y]) => at(x, y));
    const n = (v: Vec2) => `${r2(v[0])} ${r2(v[1])}`;
    let d = `M${n(p[0]!)}`;
    for (let i = 1; i < p.length; i += 3) d += `C${n(p[i]!)} ${n(p[i + 1]!)} ${n(p[i + 2]!)}`;
    // A frame that would draw the same thing writes nothing.
    const key = `${d}${eye}${r2(s.open.x)}${r2(s.smile.x)}${r2(yaw.x * 40)}${r2(pitch.x * 40)}${r2(s.gazeX.x * 40)}${r2(s.gazeY.x * 40)}${r2(s.gape.x)}${arms.map((a) => `${r2(a.x.x)}${r2(a.y.x)}${r2(a.phase)}`).join()}`;
    if (key === last) return;
    last = key;
    skull.setAttribute("d", `${d}Z`);
    edge.setAttribute("d", `${d}Z`);
    rim.setAttribute("d", `${d}Z`);
    // The head less the same head moved to the light, top left, leaves the shade down the other side.
    const lit = p.map((v): Vec2 => [v[0] - 9 * o.scale, v[1] - 5 * o.scale]);
    let e = `M${n(lit[0]!)}`;
    for (let i = 1; i < lit.length; i += 3) e += `C${n(lit[i]!)} ${n(lit[i + 1]!)} ${n(lit[i + 2]!)}`;
    shade.setAttribute("d", `${d}Z${e}Z`);

    const lines = new Map<Arm, Vec2[]>();
    for (const a of arms) {
      const root = at(a.rest.root[0] * a.side, a.rest.root[1]);
      const line = spine(root, free(a.x.x, a.y.x), { bend: a.bend.x, curl: a.curl.x, amp: a.rest.sway * a.side, phase: a.phase });
      a.path.setAttribute("d", smooth(outline(line, o.scale)));
      a.pale.setAttribute("d", `${smooth(belly(line, a.side, o.scale))}Z`);
      a.cups.setAttribute("d", suckers(line, a.side, o.scale));
      lines.set(a, line);
    }
    if (web) {
      // Skin from each arm to the next, hollowed between them.
      const round = [...ROUND.map((i) => arms[i * 2]!), ...ROUND.slice().reverse().map((i) => arms[i * 2 + 1]!)];
      const pts = round.map((a) => lines.get(a)![Math.round(SEGMENTS * 0.42)]!);
      const heart = at(0, -26);
      let w = `M${n(at(-30, -34))}L${n(pts[0]!)}`;
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1]!, pts[i]!];
        const m: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        w += `Q${n([m[0] + (heart[0] - m[0]) * 0.34, m[1] + (heart[1] - m[1]) * 0.34])} ${n(b)}`;
      }
      web.setAttribute("d", `${w}L${n(at(30, -34))}Z`);
    }

    const spot = (lon: number, lat: number) => {
      const q = onHead(lon, lat, yaw.x, pitch.x);
      return { p: at(q.x, q.y), z: q.z };
    };
    freckles.forEach((f, i) => {
      const [lon, lat, size] = FRECKLES[i]!;
      const q = spot(lon, lat);
      // They swell one after another, the way an octopus's skin changes.
      const r = size * o.scale * (1 + 0.16 * Math.sin(clock * 1.5 + lon * 3));
      f.setAttribute("cx", String(r2(q.p[0])));
      f.setAttribute("cy", String(r2(q.p[1])));
      f.setAttribute("rx", String(r2(r * clamp(Math.cos(lon + yaw.x), 0.3, 1))));
      f.setAttribute("ry", String(r2(r)));
      f.setAttribute("opacity", String(r2(clamp(q.z * 4, 0, 1) * 0.6)));
    });
    hearts.forEach((h, i) => {
      const [lon, lat, size] = HEARTS[i]!;
      const q = spot(lon, lat);
      const round = clamp(Math.cos(lon + yaw.x), 0.15, 1);
      h.setAttribute("transform", `translate(${n(q.p)})rotate(${r2(lon * 24)})scale(${r2(size * o.scale * (0.45 + 0.55 * round))} ${r2(size * o.scale)})`);
      h.setAttribute("opacity", q.z > 0.02 ? "1" : "0");
    });
    [-1, 1].forEach((side, i) => {
      const e = eyes[i]!;
      const seen = onHead(0.34 * side, -0.12, yaw.x + (s.gazeX.x - yaw.x) * 0.3, pitch.x + (s.gazeY.x - pitch.x) * 0.3);
      const q = { p: at(seen.x, seen.y) };
      const flat = clamp(Math.cos(0.34 * side + yaw.x), 0.3, 1);
      const k = o.scale;
      const shut = eye !== "open" || s.open.x < 0.14;
      e.ball.setAttribute("cx", String(r2(q.p[0])));
      e.ball.setAttribute("cy", String(r2(q.p[1])));
      e.ball.setAttribute("rx", String(r2(8.4 * k * flat)));
      e.ball.setAttribute("ry", String(r2(Math.max(0.4, 10.6 * k * s.open.x))));
      e.shine.setAttribute("cx", String(r2(q.p[0] + (2.6 + s.gazeX.x * 3.4) * k)));
      e.shine.setAttribute("cy", String(r2(q.p[1] - (4.2 + s.gazeY.x * 3) * k * s.open.x)));
      e.shine.setAttribute("rx", String(r2(3.1 * k * flat)));
      e.shine.setAttribute("ry", String(r2(3.1 * k * clamp(s.open.x, 0, 1))));
      e.glint.setAttribute("cx", String(r2(q.p[0] - 2.8 * k * flat)));
      e.glint.setAttribute("cy", String(r2(q.p[1] + 4 * k * s.open.x)));
      e.glint.setAttribute("rx", String(r2(1.3 * k * flat)));
      e.glint.setAttribute("ry", String(r2(1.3 * k * clamp(s.open.x, 0, 1))));
      for (const x of [e.ball, e.shine, e.glint]) x.setAttribute("opacity", shut ? "0" : "1");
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
    // Shut, it's one line; open, the lower lip drops and it fills with ink.
    const lip = s.gape.x * 9 * o.scale;
    const left = `M${r2(m.p[0] - mw)} ${r2(m.p[1] - md * 0.25)}`;
    mouth.setAttribute("d", lip > 0.4 ? `${left}q${r2(mw)} ${r2(md * 0.36)} ${r2(mw * 2)} 0c${r2(-mw * 0.1)} ${r2(md + lip)} ${r2(-mw * 1.9)} ${r2(md + lip)} ${r2(-mw * 2)} 0Z` : `${left}c${r2(mw * 0.35)} ${r2(md)} ${r2(mw * 1.65)} ${r2(md)} ${r2(mw * 2)} 0`);
    mouth.setAttribute("class", lip > 0.4 ? "la-face la-eye" : "la-face");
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
      s.gazeX.t = s.yaw.t;
      s.gazeY.t = s.pitch.t;
      const away = ask.away ?? [0, 0];
      const stream = still ? 0 : (ask.stream ?? 0);
      s.awayX.t = away[0];
      s.awayY.t = away[1];
      // His soft crown trails behind when he moves sideways.
      s.lean.t = s.yaw.t * 14 + (mood === "sleep" ? 7 : 0) - clamp((s.awayX.v / o.scale) * 0.12, -16, 16);
      const breath = Math.sin(clock * (mood === "sleep" ? 1.2 : 2)) * (mood === "sleep" ? 0.03 : 0.012);
      const hop = mood === "cheer" && !still ? Math.max(0, Math.sin(clock * 5.2)) * 11 : 0;
      s.squash.t = (o.face ? 0 : breath) - hop * 0.004;
      s.puff.t = o.face ? 0 : breath * 2.2 - stream * 0.07;
      s.gape.t = mood === "cheer" ? 1 : 0;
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
        // No two arms curl the same.
        let [bend, curl] = [a.rest.bend, a.rest.curl * (1 + 0.28 * Math.sin(a.own * 4.1))];
        let free = true;
        if (i === HAND) {
          const reach = a.side < 0 ? ask.left : ask.right;
          free = !reach && !(mood === "cheer" || mood === "worried" || (mood === "wave" && a.side > 0));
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
        if (free && !still) {
          // At rest every arm drifts a little, and now and then one lifts and lies down again somewhere near.
          const step = Math.pow(Math.max(0, Math.sin(clock * 0.62 + a.own * 2.4)), 14) * (mood === "sleep" ? 0 : 1);
          tip = [tip[0] + a.side * (Math.sin(clock * 0.7 + a.own) * 3.4 + step * 7), tip[1] + Math.cos(clock * 0.9 + a.own * 1.3) * 1.8 - step * 13];
          curl += Math.sin(clock * 0.8 + a.own) * 0.5 - step * 1.3;
        }
        if (stream && free) {
          const [behind, wide] = [Math.max(0, stream), Math.max(0, -stream)];
          tip = [tip[0] * (1 - behind * 0.42) + a.side * wide * 16, tip[1] + (112 - tip[1] * 0.4) * behind - wide * 16];
          bend = bend * (1 - behind * 0.8) + wide * 0.4;
          curl = curl * (1 - behind * 0.75);
        }
        if (ask.away && !(i === HAND && (a.side < 0 ? ask.left : ask.right))) tip = [tip[0] + away[0] / o.scale, tip[1] + away[1] / o.scale];
        // Water holds the end back: a quick move bends it the other way, and it swings past and settles.
        const dx = a.x.x - a.rest.root[0] * a.side - s.awayX.x / o.scale;
        const dy = a.y.x - a.rest.root[1] - s.awayY.x / o.scale;
        const turning = ((dx * a.y.v - dy * a.x.v) / Math.max(30, Math.hypot(dx, dy))) * a.side;
        curl -= clamp(turning * 0.011, -1.6, 1.6);
        a.x.t = tip[0];
        a.y.t = tip[1];
        a.bend.t = bend * a.side;
        a.curl.t = curl * a.side;
        if (!still) a.phase += dt * (mood === "sleep" ? 0.9 : mood === "cheer" ? 5 : 1.9);
      }

      let moving = false;
      for (const x of Object.values(s)) moving = stepS(x, dt) || moving;
      for (const a of arms) for (const x of [a.x, a.y, a.bend, a.curl]) moving = stepS(x, dt) || moving;
      draw(clock);
      // His whole body is always a little alive; the small face rests between looks and blinks.
      return !still && (!o.face || moving || closing);
    },
  };
}
