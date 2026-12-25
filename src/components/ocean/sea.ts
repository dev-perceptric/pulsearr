import { clamp, r2, type Vec2 } from "../../lib/hairline/iso.ts";
import { reducedMotion, spring, stepS } from "../../lib/hairline/motion.ts";
import { mk, register } from "../../lib/hairline/stage.ts";
import { otto, type Ask } from "../otto/rig.ts";
import { pointer } from "../otto/stage.ts";
import { bubbles, crab, jelly, school, turtle, whale } from "./life.ts";
import { anemone, chest, coral, dice, fan, kelp, put, rock, sponges, starfish, type Living, type Moment } from "./reef.ts";

// Otto at home (docs/brand.md, "The sea"): the whole of a panel is water, from the waves at the top down to the reef he sits
// on. The depth is flat bands, each darker than the one above. Everything is measured from the panel's own size, so it
// fills any screen: a short one keeps the reef and Otto, and a tall one gets the open water above him.

const WAY = 20;
/** Where he is in his swim, `k` seconds into it: how far up (0 to 1), and what his arms do (`Ask.stream`). */
export function swim(k: number): { up: number; stream: number } {
  if (k < 0 || k > 6.6) return { up: 0, stream: 0 };
  // Two strokes up with his arms behind him, a wide glide down, and a soft landing.
  if (k < 0.5) return { up: -0.05, stream: -0.35 };
  if (k < 1.3) return { up: 0.55, stream: 1 };
  if (k < 1.8) return { up: 0.6, stream: -0.5 };
  if (k < 2.7) return { up: 1, stream: 1 };
  if (k < 3.3) return { up: 1.03, stream: 0.1 };
  return { up: Math.max(0, 1 - (k - 3.3) / 2.7), stream: k < 5.8 ? -0.9 : 0 };
}

export function mountOcean(svg: SVGSVGElement): () => void {
  let clear = () => {};
  let size = "";
  // A new size draws the sea again, at the same moment.
  const clock = { t: 0 };
  const watch = new ResizeObserver(([e]) => {
    const { width, height } = e!.contentRect;
    const now = `${Math.round(width)} ${Math.round(height)}`;
    if (now === size) return;
    size = now;
    clear();
    clear = width > 0 && height > 0 ? build(svg, width, height, clock) : () => {};
    if (!clock.t) svg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" });
  });
  watch.observe(svg);
  return () => {
    watch.disconnect();
    clear();
  };
}

function build(svg: SVGSVGElement, width: number, height: number, clock: { t: number }): () => void {
  const s = clamp(Math.min(width / 740, height / 940), 0.62, 2.4);
  const [w, h] = [width / s, height / s];
  svg.setAttribute("viewBox", `0 0 ${r2(w)} ${r2(h)}`);
  const tall = h > 640;
  const mid = w / 2;
  const roll = dice(11);

  const layer = (cls = "") => mk("g", { class: cls }, svg);
  const [sky, water, rays, far, open, reef, air, middle, over, close] = [layer(), layer(), layer("sea-rays"), layer(), layer(), layer(), layer(), layer("la"), layer(), layer()];
  const living: Living[] = [];

  /* ---------- the water ---------- */

  const top = tall ? h * 0.085 : h * 0.13;
  const wave = (x: number, t: number, i: number) => Math.sin(x * 0.012 + t * (0.5 - i * 0.05) + i * 1.9) * (7 + i * 1.6) + Math.sin(x * 0.027 - t * 0.38 + i) * 3.4;
  const surface = (x: number, t: number) => top + wave(x, t, 0);
  const depths = [0, 0.1, 0.23, 0.39, 0.58, 0.78].map((k, i) => ({
    i,
    y: top + (h - top) * k,
    fill: mk("path", { class: `sea-depth-${i + 1}` }, water),
    line: mk("path", { class: i ? "sea-line" : "sea-line sea-foam" }, water),
  }));
  living.push(({ t }) => {
    for (const d of depths) {
      let line = "";
      for (let x = -20; x < w + 40; x += 22) line += `${line ? "L" : "M"}${x} ${r2(d.y + wave(x, t, d.i))}`;
      d.line.setAttribute("d", line);
      d.fill.setAttribute("d", `${line}V${r2(h + 4)}H-20Z`);
    }
  });

  // Light comes down from the top left, in shafts that sway.
  const shafts = [0.06, 0.2, 0.31, 0.52, 0.71].map((k, i) => ({ x: k * w * 1.1, wide: 26 + ((i * 37) % 46), el: mk("path", {}, rays), i }));
  living.push(({ t }) => {
    for (const f of shafts) {
      const a = 0.24 + Math.sin(t * 0.16 + f.i * 1.3) * 0.05;
      const long = h - top;
      const x = f.x + Math.sin(t * 0.2 + f.i * 2) * 14;
      f.el.setAttribute("d", `M${r2(x)} ${r2(top + 8)}h${f.wide}L${r2(x + f.wide * 2.3 + long * a)} ${r2(top + long)}H${r2(x + long * a)}Z`);
      f.el.setAttribute("opacity", String(r2(0.62 + 0.38 * Math.sin(t * 0.5 + f.i * 2.2))));
    }
  });

  // A small boat rides the waves.
  const boat = mk("g", {}, sky);
  mk("path", { class: "sea-boat", d: "M-30 0H32C28 12 20 16 12 16H-14C-22 16-28 10-30 0Z" }, boat);
  mk("path", { class: "sea-boat", d: "M2-3V-56C22-44 30-24 30-9Z" }, boat);
  mk("path", { class: "sea-boat sea-pick", d: "M-4-8V-44C-14-34-22-22-24-8Z" }, boat);
  living.push(({ t }) => {
    const x = w * 0.76 + Math.sin(t * 0.05) * w * 0.1;
    const lean = (Math.atan2(surface(x + 24, t) - surface(x - 24, t), 48) * 180) / Math.PI;
    boat.setAttribute("transform", `translate(${r2(x)} ${r2(surface(x, t) - 9)})rotate(${r2(lean * 1.4 + Math.sin(t * 0.9) * 2)})scale(${tall ? 0.86 : 0.5})`);
  });

  /* ---------- far away ---------- */

  const hill = (cls: string, y: number, high: number, seed: number) => {
    let d = `M-60 ${h + 4}`;
    for (let x = -60; x <= w + 100; x += 34) d += `L${x} ${r2(y - high * (0.5 + 0.32 * Math.sin(x * 0.009 + seed) + 0.2 * Math.sin(x * 0.023 + seed * 2)) - high * 0.9 * Math.pow(Math.abs(x - mid) / mid, 2))}`;
    mk("path", { class: cls, d: `${d}V${h + 4}Z` }, far);
  };
  if (tall) living.push(whale(far, { w, y: h * 0.255 }, 0.94));
  hill("sea-hill-far", tall ? h - 210 : h - 96, tall ? 120 : 44, 1.3);
  const ground = h - (tall ? 118 : 40);
  for (const [x, up, high, phase] of [[0.05, 60, 330, 0.4], [0.16, 40, 230, 2.2], [0.87, 40, 260, 1.1], [0.965, 60, 370, 3]] as const) living.push(kelp(far, [w * x, ground - up * (tall ? 1 : 0.2)], high * (tall ? 1 : 0.62), { cls: "kelp-far", leaf: 40, phase }));
  hill("sea-hill", tall ? h - 140 : h - 62, tall ? 84 : 30, 4.1);

  /* ---------- open water ---------- */

  if (tall) {
    living.push(jelly(open, [w * 0.14, h * 0.45], 1, 0.4), jelly(open, [w * 0.885, h * 0.36], 0.8, 2.6), jelly(open, [w * 0.7, h * 0.27], 0.46, 4.4));
    living.push(turtle(open, { w, y: h * 0.415 }, 0.88));
  } else living.push(jelly(open, [w * 0.13, h * 0.4], 0.62, 0.4));
  living.push(school(open, tall ? 24 : 12, (t) => [mid + Math.sin(t * 0.23 - 0.9) * w * 0.44, h * (tall ? 0.335 : 0.34) + Math.sin(t * 0.41) * h * 0.07], tall ? 1 : 0.7, 5));

  /* ---------- the reef ---------- */

  const seat: Vec2 = [mid, h - (tall ? 226 : 78)];
  const own = tall ? 1.3 : 0.98;
  const foam = bubbles(air, surface);
  const puff = (p: Vec2) => foam.add(p);
  const sand = (y: number) => {
    let d = "";
    for (let x = -20; x <= w + 40; x += 26) d += `${d ? "L" : "M"}${x} ${r2(y + Math.sin(x * 0.011 + 0.6) * 9 + Math.sin(x * 0.03) * 3)}`;
    return d;
  };
  const back = mk("g", {}, reef);
  coral(back, [mid - 150 * own * 0.8, seat[1] - 6], tall ? 1.12 : 0.72, 21, "sea-coral-back");
  coral(back, [mid + 138 * own * 0.8, seat[1] - 10], tall ? 0.94 : 0.62, 8, "sea-coral-back");
  mk("path", { class: "sea-sand", d: `${sand(ground)}V${h + 4}H-20Z` }, reef);
  mk("path", { class: "sea-crease", d: sand(ground) }, reef);
  // Ripples in the sand.
  let ripples = "";
  for (let i = 0; i < (tall ? 26 : 8); i++) {
    const [x, y, long] = [roll() * w, ground + 22 + roll() * (h - ground - 24), 26 + roll() * 50];
    ripples += `M${r2(x)} ${r2(y)}q${r2(long / 4)} -5 ${r2(long / 2)} 0t${r2(long / 2)} 0`;
  }
  mk("path", { class: "sea-crease", d: ripples }, reef);
  if (tall) {
    living.push(sponges(reef, [mid + 246, h - 142], puff));
    living.push(fan(reef, [mid - 232, h - 128], 1.24, 0.7));
  } else living.push(sponges(mk("g", {}, reef), [mid + 205, h - 26], puff));
  rock(reef, [seat[0] + 12, seat[1] + 54 * own], 158 * own, 40 * own, 3);
  rock(reef, seat, 130 * own, 42 * own, 9);
  living.push(anemone(reef, [mid - 128 * own, seat[1] + 66 * own], own * 0.7, 0.3));
  starfish(reef, [mid + 92 * own, seat[1] + 92 * own], own * 0.68, 14);

  /* ---------- Otto ---------- */

  const shadow = mk("ellipse", { class: "sea-shadow", rx: r2(96 * own), ry: r2(36 * own) }, reef);
  const he = otto(middle, { x: seat[0], y: seat[1], scale: own });
  const ink = Array.from({ length: 8 }, (_, i) => ({ el: mk("circle", { class: "sea-ink", r: 10, opacity: 0 }, reef), i }));

  /* ---------- in front ---------- */

  if (tall) {
    living.push(chest(over, [mid - 218, h - 52], puff));
    living.push(crab(over, [mid + 168, h - 26], 80, 0.92));
  } else living.push(crab(over, [mid - 200, h - 16], 40, 0.6));
  const dust = Array.from({ length: tall ? 34 : 14 }, () => ({ x: roll() * w, y: top + 40 + roll() * (h - top - 60), v: 3 + roll() * 7, k: roll() * 6, el: mk("circle", { class: "sea-dust", r: r2(0.9 + roll() * 1.5) }, over) }));
  living.push(({ t }) => {
    for (const d of dust) {
      d.el.setAttribute("cx", String(r2((((d.x + t * d.v + Math.sin(t * 0.4 + d.k) * 12) % w) + w) % w)));
      d.el.setAttribute("cy", String(r2(d.y + Math.sin(t * 0.3 + d.k * 2) * 16)));
    }
  });
  for (const [x, high, phase, lean] of [[-0.005, 430, 1.4, 0.16], [0.055, 190, 0.2, 0.05], [0.945, 210, 3.4, -0.06], [1.01, 470, 2.5, -0.18]] as const) living.push(kelp(close, [w * x, h + 14], high * (tall ? 1 : 0.42), { cls: "kelp-near", leaf: tall ? 62 : 34, phase, lean }));

  /* ---------- the clock ---------- */

  // The far things move less than the near ones when the pointer crosses the sea.
  const shift = spring(0, { k: 30, c: 11, eps: 0.02 });
  const deep = [[far, 5], [open, 10], [close, -16]] as const;
  const high = tall ? 168 : 26;
  const view = { x: 0, y: 0, w, h };
  let ptr: Vec2 | null = null;
  /** The pointer anywhere on the page: Otto looks up from his sea at the form too. */
  let seen: Vec2 | null = null;
  let poked = 0;
  let was = 0;
  const rise = spring(0, { k: 46, c: 12, eps: 0.002 });
  let breath = 0;
  const loop = register(svg, (dt) => {
    const still = reducedMotion();
    const t = (clock.t += dt);
    const m: Moment = { dt, t: still ? 2 : t, ptr: still ? null : ptr };
    for (const live of living) live(m);
    foam.tick(m);
    shift.t = m.ptr ? clamp((m.ptr[0] - mid) / mid, -1, 1) : 0;
    stepS(shift, dt);
    for (const [g, by] of deep) g.setAttribute("transform", `translate(${r2(-shift.x * by)} 0)`);

    // He waves when you come in, then again before every swim.
    const k = t % WAY;
    const go = poked > 0 || still ? { up: 0, stream: 0 } : swim(k - 9);
    const up = go.up * high;
    const ask: Ask = { mood: k < 6.4 || still ? "wave" : "calm", away: [Math.sin((k - 9) * 1.1) * 34 * clamp(go.up, 0, 1), -up], stream: go.stream, look: still ? null : (seen ?? (go.stream > 0.5 ? [mid + 40, 0] : null)) };
    poked = Math.max(0, poked - dt);
    if (poked > 0) ask.mood = "cheer";
    // A stroke pushes a handful of bubbles out behind him, and he breathes one out now and then.
    if (go.stream === 1 && was !== 1) for (let i = 0; i < 6; i++) foam.add([mid + (i - 2.5) * 15, seat[1] - up * 0.7 + (i % 3) * 12]);
    if (was < 0 && go.stream === 0 && go.up < 0.1 && k > 14) he.bounce(0.5);
    was = go.stream;
    if (!still && (breath -= dt) <= 0) {
      breath = 3.6;
      foam.add([mid - 62 * own, seat[1] - 62 * own - up], 4.5);
    }
    rise.t = go.up;
    stepS(rise, dt);
    put(shadow, [seat[0] - shift.x * 2, seat[1]], 0, 1 - 0.42 * rise.x);
    shadow.setAttribute("opacity", String(r2(0.42 - 0.26 * rise.x)));
    for (const c of ink) {
      const age = clamp((1.5 - poked) / 1.5 - c.i * 0.03, 0, 1);
      const out = Math.sqrt(age) * (74 + (c.i % 3) * 26) * own;
      const a = c.i * 2.4;
      c.el.setAttribute("cx", String(r2(mid + Math.cos(a) * out)));
      c.el.setAttribute("cy", String(r2(seat[1] - 40 * own + Math.sin(a) * out * 0.5)));
      c.el.setAttribute("r", String(r2((16 + (c.i % 3) * 9 + age * 34) * own)));
      c.el.setAttribute("opacity", poked > 0 ? String(r2(0.42 * (1 - age) * Math.min(1, age * 8))) : "0");
    }
    he.tick(dt, t, ask);
    return !still;
  });

  // Pressing him makes him hop in a puff of ink; pressing the water leaves bubbles there.
  const press = (e: PointerEvent) => {
    if (reducedMotion()) return;
    const r = svg.getBoundingClientRect();
    const p: Vec2 = [((e.clientX - r.left) / r.width) * w, ((e.clientY - r.top) / r.height) * h];
    if (he.g.contains(e.target as Node)) {
      poked = 1.5;
      he.bounce(1);
      for (let i = 0; i < 5; i++) foam.add([mid + (i - 2) * 26, seat[1] - 60 * own - (i % 2) * 20]);
    } else if (p[1] > top) for (let i = 0; i < 5; i++) foam.add([p[0] + Math.cos(i * 2.4) * 13, p[1] + Math.sin(i * 2.4) * 13]);
  };
  svg.addEventListener("pointerdown", press);
  const forget = pointer(svg, view, (p, inside) => {
    ptr = inside ? p : null;
    seen = p;
  });
  return () => {
    forget();
    svg.removeEventListener("pointerdown", press);
    loop.unregister();
    svg.replaceChildren();
  };
}
