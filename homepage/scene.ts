// The hero's picture: a small street map in Hairline's isometric lines. On the left, visitors leave the places people find
// you and walk into the product; on the right, the ones who paid walk out to a column that carries their plan's price.
// The same map is mirrored for the right side. Nothing here is a chart: it shows what the product does.
import { aliasOf, FACES } from "../src/components/critters.ts";
import { box, ground, P, type Solid } from "../src/components/otto/props.ts";
import { clamp, r2, type Vec2 } from "../src/lib/hairline/iso.ts";
import { reducedMotion, spring, stepS, type Spring } from "../src/lib/hairline/motion.ts";
import { mk, register } from "../src/lib/hairline/stage.ts";

/** A place on the map: steps across (negative is left) and steps down. One step is 40 by 20 pixels, so every road is isometric. */
type Place = [across: number, down: number];
const at = ([a, d]: Place): Vec2 => [200 + a * 40, d * 20];

const ROAD: Place[] = [[0.6, 3], [-2.2, 5.8], [0.8, 8.8], [-2.2, 11.8], [2, 16], [-1.4, 19.4], [6, 26.8]];
const STOPS: { place: Place; joins: number }[] = [
  { place: [0.6, 3], joins: 0 },
  { place: [-3.7, 4.3], joins: 1 },
  { place: [2, 7.6], joins: 2 },
  { place: [-3.7, 10.3], joins: 3 },
  { place: [3.4, 14.6], joins: 4 },
  { place: [-3.5, 17.3], joins: 5 },
];

type Way = { points: Vec2[]; long: number[]; total: number };
function way(points: Vec2[]): Way {
  const long = [0];
  for (let i = 1; i < points.length; i++) long.push(long[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  return { points, long, total: long[long.length - 1]! };
}
function along(w: Way, d: number): Vec2 {
  let i = 1;
  while (i < w.long.length - 1 && w.long[i]! < d) i++;
  const k = clamp((d - w.long[i - 1]!) / (w.long[i]! - w.long[i - 1]!), 0, 1);
  const [a, b] = [w.points[i - 1]!, w.points[i]!];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
const line = (points: readonly Vec2[]) => points.map((p, i) => `${i ? "L" : "M"}${r2(p[0])} ${r2(p[1])}`).join("");

/** A visitor's face on a pin, standing on the floor. */
function walker(parent: Element) {
  const g = mk("g", {}, parent);
  mk("ellipse", { class: "shade", rx: 9, ry: 4.5 }, g);
  const body = mk("g", {}, g);
  const back = mk("circle", { class: "coin", r: 17 }, body);
  const head = mk("g", { transform: "translate(-16.4 -16.4)scale(.82)" }, body);
  return {
    wear(id: string) {
      const { animal, coat } = aliasOf(id);
      back.setAttribute("class", `coin c-${coat}`);
      head.setAttribute("class", `c-${coat}`);
      head.replaceChildren();
      for (const s of FACES[animal]) mk(s.tag, { ...s.at, class: `${{ fur: "f", back: "b", white: "w", ink: "k", none: "n" }[s.fill]}${s.line ? " o" : ""}` }, head);
    },
    put(p: Vec2, o: number, hop: number, size = 1) {
      g.setAttribute("transform", `translate(${r2(p[0])} ${r2(p[1])})scale(${r2(size)})`);
      g.setAttribute("opacity", String(r2(clamp(o, 0, 1))));
      body.setAttribute("transform", `translate(0 ${r2(-22 - hop)})`);
    },
  };
}

/** The logo's own file, taken from the stylesheet so the page holds it once. */
function fileOf(name: string): string {
  const el = document.createElement("i");
  el.className = `l-${name}`;
  document.body.append(el);
  const url = /url\("(.*)"\)$/.exec(getComputedStyle(el).backgroundImage)?.[1] ?? "";
  el.remove();
  return url.replace(/\\"/g, '"');
}

const HALF = 33;
const SPEED = 44;
let turn = 0;
/** A random visitor. The last part steps through the animals, so no two of the same kind walk together. */
const newId = () => {
  turn = (turn + 7) % 20;
  const hex = () => Math.floor(Math.random() * 16 ** 6).toString(16).padStart(6, "0");
  const last = (Math.floor(Math.random() * 800_000) * 20 + turn).toString(16).padStart(6, "0").slice(-6);
  return `${hex()}aa-aaaa-4aaa-aaa${hex().slice(0, 1)}-${hex()}${last}`;
};

export type Scene = { pause(on: boolean): void };

export function mountHero(svg: SVGSVGElement, side: "in" | "out", labels: readonly string[], small = false): Scene {
  // A phone gets the lower part of the map, with everything on it a little bigger.
  const skip = small ? 2 : 0;
  if (small) svg.setAttribute("viewBox", "0 140 400 420");
  const stops = STOPS.slice(skip);
  const road = ROAD.slice(skip);
  const size = small ? 1.5 : 1;
  const flip = side === "in" ? 1 : -1;
  const spot = ([a, d]: Place): Vec2 => at([a * flip, d]);
  const roads = mk("g", {}, svg);
  const things = mk("g", {}, svg);
  const people = mk("g", {}, svg);
  const chips = mk("g", {}, svg);

  mk("path", { class: "road", d: line(road.map(spot)) }, roads);
  const ways = stops.map(({ place, joins }) => {
    const points = [spot(place), ...ROAD.slice(joins).map(spot)].filter((p, i, all) => !i || p[0] !== all[i - 1]![0] || p[1] !== all[i - 1]![1]);
    if (joins) mk("path", { class: "road", d: line(points.slice(0, 2)) }, roads);
    return way(side === "in" ? points : points.reverse());
  });

  type Thing = { solid: Solid; top: SVGElement | null; lift: Spring; c: Vec2; s: Vec2; tall: number; chip?: SVGGElement; seen: number };
  const all: Thing[] = stops.map(({ place }, i) => ({ place, i }))
    .sort((a, b) => a.place[1] - b.place[1])
    .map(({ place, i }) => {
      const s = spot(place);
      const c = ground(s);
      const g = mk("g", {}, things);
      const price = Number(labels[i + skip]!.replace(/\D/g, ""));
      const half = side === "in" ? HALF : 22;
      if (side === "out") box(g, c[0] - HALF, c[1] - HALF, c[0] + HALF, c[1] + HALF, 11, 3).set(-7, 0);
      const solid = box(g, c[0] - half, c[1] - half, c[0] + half, c[1] + half, side === "in" ? 11 : 6, 3);
      let top: SVGElement | null = null;
      if (side === "in") {
        top = mk("g", {}, g);
        mk("image", { href: fileOf(labels[i + skip]!), x: -19, y: -19, width: 38, height: 38, preserveAspectRatio: "xMidYMid meet" }, top);
      }
      const thing: Thing = { solid, top, lift: spring(0, { k: 170, c: 20 }), c, s, tall: side === "in" ? 10 : 10 + Math.sqrt(price) * 5, seen: 0 };
      if (side === "out") {
        solid.g.classList.add("paid");
        const chip = mk("g", { class: "chip" }, chips);
        const w = 18 + labels[i + skip]!.length * 7.6;
        mk("rect", { x: -w / 2, y: -13, width: w, height: 24, rx: 6 }, chip);
        mk("text", { x: 0, y: 4, "text-anchor": "middle" }, chip).textContent = labels[i + skip]!;
        thing.chip = chip;
      }
      return { thing, i };
    })
    .sort((a, b) => a.i - b.i)
    .map((x) => x.thing);

  const [o, ax, ay] = [P(0, 0, 0), P(1, 0, 0), P(0, 1, 0)];
  const flat = (p: Vec2, z: number) => {
    const q = P(p[0], p[1], z);
    return `matrix(${r2(ax[0] - o[0])} ${r2(ax[1] - o[1])} ${r2(ay[0] - o[0])} ${r2(ay[1] - o[1])} ${r2(q[0])} ${r2(q[1])})`;
  };

  // Each walker starts at its own moment, and gets a new face every time round.
  const crowd = (side === "in" ? 10 : 6) - (small ? 3 : 0);
  const walkers = Array.from({ length: crowd }, (_, i) => {
    const w = walker(people);
    w.wear(newId());
    if (side === "out") people.lastElementChild!.classList.add("paying");
    const route = side === "in" ? i % ways.length : [1, 3, 0, 2, 5, 4][i % 6]! % ways.length;
    return { w, route, d: ways[route]!.total * ((i * 0.618) % 1) };
  });

  let paused = false;
  let ptr: Vec2 | null = null;
  const loop = register(svg, (dt) => {
    const still = reducedMotion() || paused;
    let busy = !still;
    for (const t of all) {
      const near = ptr ? clamp(1 - Math.hypot(ptr[0] - t.s[0], ptr[1] - t.s[1]) / 90, 0, 1) : 0;
      t.seen = Math.max(0, t.seen - dt);
      t.lift.t = near * 12 + (t.seen > 0 && side === "out" ? 5 : 0);
      busy = stepS(t.lift, dt) || busy;
      const z = t.lift.x;
      if (side === "in") t.solid.set(z, z + t.tall, near > 0.35);
      else t.solid.set(0, t.tall + z, near > 0.35 || t.seen > 0);
      t.top?.setAttribute("transform", flat(t.c, z + t.tall));
      if (t.chip) {
        const p = P(t.c[0], t.c[1], t.tall + z);
        const show = still ? 1 : clamp(t.seen * 3, 0, 1) * clamp((2.6 - t.seen) * 5, 0, 1);
        t.chip.setAttribute("transform", `translate(${r2(p[0])} ${r2(p[1] - 34 * size - (still ? 0 : (2.6 - t.seen) * 4))})scale(${size})`);
        t.chip.setAttribute("opacity", String(r2(Math.max(show, near))));
      }
    }
    for (const one of walkers) {
      const route = ways[one.route]!;
      if (!still) one.d += dt * SPEED;
      if (one.d >= route.total) {
        if (side === "out") all[one.route]!.seen = 2.6;
        one.d = 0;
        one.w.wear(newId());
      }
      const p = along(route, one.d);
      const edge = 34;
      const fade = Math.min(clamp(one.d / edge, 0, 1), side === "out" ? clamp((route.total - one.d) / edge, 0, 1) : 1);
      one.w.put(p, fade, Math.abs(Math.sin(one.d * 0.14)) * 3, size);
    }
    return busy;
  });

  const view = svg.viewBox.baseVal;
  window.addEventListener("pointermove", (e) => {
    const r = svg.getBoundingClientRect();
    const inside = e.clientX > r.left - 40 && e.clientX < r.right + 40 && e.clientY > r.top - 40 && e.clientY < r.bottom;
    const next: Vec2 | null = inside ? [view.x + ((e.clientX - r.left) / r.width) * view.width, view.y + ((e.clientY - r.top) / r.height) * view.height] : null;
    if (next || ptr) loop.wake();
    ptr = next;
  }, { passive: true });
  return {
    pause(on) {
      paused = on;
      loop.wake();
    },
  };
}
