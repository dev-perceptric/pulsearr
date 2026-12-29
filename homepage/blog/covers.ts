// The blog's covers, one per article: a Hairline figure in our blue, the tools' logos on platforms around it and visitors
// walking in, on the same isometric floor as the homepage's hero. scripts/covers.mjs opens this in a browser and saves pictures.
// The figures Hairline doesn't have (towers, coins, a cookie...) are drawn here in the same lines.
import * as H from "@lucasmarkes/hairline";
import { aliasOf, FACES } from "../../src/components/critters.ts";
import { P as onStage } from "../../src/components/otto/props.ts";
import { poly, r2, rrect, type Vec2 } from "../../src/lib/hairline/iso.ts";
import { mk } from "../../src/lib/hairline/stage.ts";
import type { Cover } from "./plan.ts";

const W = 1600;
const HEIGHT = 900;
const MIDDLE: Vec2 = [W / 2, HEIGHT / 2];
/** The room the figure has in the middle. */
const ROOM: Vec2 = [690, 600];
const SETTLED = 4200;

const [ZERO_X, ZERO_Y] = onStage(0, 0, 0);
/** The homepage's isometric view, with the middle of the floor at 0, 0. */
const P = (x: number, y: number, z: number): Vec2 => { const [a, b] = onStage(x, y, z); return [a - ZERO_X, b - ZERO_Y]; };

type Flat = readonly Vec2[];
type Look = { fill?: string; edge?: string; top?: string; width?: number };
const flat = (points: Flat, z: number) => poly(points.map(([x, y]) => P(x, y, z)));
/** A flat shape pulled up from z0 to z1. Every slice is drawn, first as an outline and then as a plate, so any shape works, dents and all. */
function pull(to: Element, points: Flat, z0: number, z1: number, look: Look = {}) {
  const { fill = "var(--plate)", edge = "var(--edge)", top = fill, width = 2.6 } = look;
  const steps = Math.max(1, Math.ceil((z1 - z0) / 1.5));
  const slices = Array.from({ length: steps + 1 }, (_, i) => z0 + ((z1 - z0) * i) / steps);
  const d = slices.map((z) => flat(points, z)).join("");
  mk("path", { d, fill: edge, stroke: edge, "stroke-width": width * 2, "stroke-linejoin": "round" }, to);
  mk("path", { d, fill, stroke: fill, "stroke-width": 0.4, "stroke-linejoin": "round" }, to);
  mk("path", { d: flat(points, z1), fill: top, stroke: edge, "stroke-width": width * 0.8, "stroke-linejoin": "round" }, to);
}
const block = (x: number, y: number, half: number, r = 8, deep = half): Flat => rrect(x - half, y - deep, x + half, y + deep, r, 6).map((q) => [q.u, q.v]);
const round = (x: number, y: number, r: number, n = 72): Flat => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
const dashed = (to: Element, a: Vec2, b: Vec2, z = 0) => mk("path", { d: `M${P(a[0], a[1], z).map(r2).join(" ")}L${P(b[0], b[1], z).map(r2).join(" ")}`, stroke: "var(--mid)", "stroke-width": 3, "stroke-dasharray": "1 10", "stroke-linecap": "round", fill: "none" }, to);

/** A visitor's face on a pin. */
function visitor(to: Element, at: Vec2, id: string, size = 1) {
  const { animal, coat } = aliasOf(id);
  const g = mk("g", { transform: `translate(${r2(at[0])} ${r2(at[1])})scale(${size})` }, to);
  mk("ellipse", { rx: 17, ry: 8.5, fill: "#0b1533", opacity: 0.16 }, g);
  mk("circle", { cy: -36, r: 31, fill: `var(--coat-${coat})`, stroke: "var(--pin)", "stroke-width": 4 }, g);
  const head = mk("g", { class: `c-${coat}`, transform: "translate(-29 -65)scale(1.45)" }, g);
  for (const s of FACES[animal]) mk(s.tag, { ...s.at, class: `${{ fur: "f", back: "b", white: "w", ink: "k", none: "n" }[s.fill]}${s.line ? " o" : ""}` }, head);
}
const ids = (n: number) => {
  const part = (k: number) => ((n * 7919 + k * 104729) % 16 ** 6).toString(16).padStart(6, "0");
  return `${part(1)}aa-aaaa-4aaa-aaa${part(2).slice(0, 1)}-${part(3)}${part(4)}`;
};

const HOT = { fill: "var(--hot)", edge: "var(--hot-edge)", top: "var(--hot-top)" };
const OWN: Record<string, (g: SVGGElement) => void> = {
  // New MRR, month after month.
  towers(g) {
    pull(g, block(0, 0, 190, 26, 62), -16, 0);
    [26, 48, 40, 78, 104, 150].forEach((tall, i) => pull(g, block(-150 + i * 60, 0, 21, 5), 0, tall, i === 5 ? HOT : {}));
  },
  // Stacks of coins, each taller than the last.
  coins(g) {
    pull(g, block(0, 0, 194, 30, 84), -16, 0);
    [2, 4, 7].forEach((many, i) => {
      for (let n = 0; n < many; n++) pull(g, round(-124 + i * 124, 0, 44), n * 16, n * 16 + 13, i === 2 ? HOT : {});
      const [x, y] = P(-124 + i * 124, 0, many * 16 - 3);
      const text = mk("text", { x, y: y + 13, "text-anchor": "middle", "font-size": 36, "font-weight": 700, fill: i === 2 ? "var(--hot-ink)" : "var(--edge)", "font-family": "Inter, Arial, sans-serif" }, g);
      text.textContent = "$";
    });
  },
  // One payment, shared with the partners who sent it.
  share(g) {
    const to: Vec2[] = [[-150, -70], [70, -150], [150, 70], [-70, 150]];
    to.forEach((p) => dashed(g, [0, 0], p));
    to.slice(0, 2).forEach(([x, y]) => { pull(g, round(x, y, 48), -8, 0); pull(g, round(x, y, 30), 0, 12, HOT); });
    pull(g, round(0, 0, 84), -12, 0);
    for (let n = 0; n < 6; n++) pull(g, round(0, 0, 54), n * 16, n * 16 + 13, n === 5 ? HOT : {});
    to.slice(2).forEach(([x, y]) => { pull(g, round(x, y, 48), -8, 0); pull(g, round(x, y, 30), 0, 12, HOT); });
  },
  // A recording: its frames in a pile, and play on top.
  play(g) {
    [0, 38, 76].forEach((z) => pull(g, block(0, 0, 150, 26, 104), z, z + 11));
    pull(g, block(0, 0, 150, 26, 104), 114, 130);
    pull(g, [[-34, -46], [50, 0], [-34, 46]], 130, 152, HOT);
  },
  // Where people look and click, as heights and colors.
  heat(g) {
    pull(g, block(0, 0, 196, 20, 150), -14, 0);
    for (let x = 0; x < 9; x++)
      for (let y = 0; y < 7; y++) {
        const near = (a: number, b: number, w: number) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / w);
        const v = Math.min(1, near(2.4, 2, 3.4) + 0.72 * near(6.6, 4.4, 2.6));
        const mix = `color-mix(in oklab, var(--hot) ${Math.round(v * 100)}%, var(--plate))`;
        pull(g, block(-164 + x * 41, -123 + y * 41, 17, 4), 0, 6 + v * 62, { fill: mix, top: mix, width: 1.8 });
      }
  },
  // A cookie with a bite out of it.
  cookie(g) {
    const bite = (a: number) => { const d = Math.abs(((a - 5.6 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); return d < 0.62 ? 150 - 62 * Math.sqrt(1 - (d / 0.62) ** 2) - 5 * Math.cos(d * 22) : 150; };
    const edge: Flat = Array.from({ length: 180 }, (_, i) => { const a = (i / 180) * 2 * Math.PI; return [bite(a) * Math.cos(a), bite(a) * Math.sin(a)]; });
    pull(g, round(0, 0, 184), -44, -30);
    pull(g, edge, 0, 34);
    ([[-70, -40, 17], [-10, 60, 20], [40, -10, 15], [-88, 48, 13], [78, 62, 16], [-20, -92, 14], [-24, 0, 11]] as const).forEach(([x, y, r]) => pull(g, round(x, y, r), 34, 42, HOT));
    pull(g, round(172, -150, 14), -30, -22, HOT);
    pull(g, round(206, -116, 9), -30, -24, HOT);
  },
  // A goal: steps up to a flag.
  goal(g) {
    [[170, 0, 20], [118, 20, 46], [68, 46, 78]].forEach(([r, a, b]) => pull(g, round(0, 0, r!), a!, b!));
    pull(g, round(0, 0, 30), 78, 90, HOT);
    const [x, y] = P(0, 0, 90);
    mk("path", { d: `M${x} ${y}V${y - 148}`, stroke: "var(--edge)", "stroke-width": 7, "stroke-linecap": "round" }, g);
    mk("path", { d: `M${x} ${y - 146}q34 -18 62 0t52 -4v62q-26 16 -52 2t-62 2z`, fill: "var(--hot)", stroke: "var(--hot-edge)", "stroke-width": 4, "stroke-linejoin": "round" }, g);
  },
  // The road from a first visit to a payment.
  road(g) {
    pull(g, block(0, 0, 216, 30, 66), -16, 0);
    dashed(g, [-196, 0], [110, 0]);
    pull(g, block(150, 0, 42, 10), 0, 96, HOT);
    const [x, y] = P(150, 0, 96);
    mk("text", { x, y: y + 15, "text-anchor": "middle", "font-size": 42, "font-weight": 700, fill: "var(--hot-ink)", "font-family": "Inter, Arial, sans-serif" }, g).textContent = "$";
    [-166, -82, 2].forEach((at, i) => visitor(g, P(at, 0, 0), ids(i * 3 + 5), 1.02));
  },
  // A dashboard lying flat: a chart, a ring and the numbers.
  board(g) {
    pull(g, block(0, 0, 200, 24, 146), -16, 0);
    pull(g, block(-62, -40, 116, 12, 84), 0, 8);
    [22, 40, 32, 58, 76].forEach((tall, i) => pull(g, block(-142 + i * 40, -40, 13, 3), 8, 8 + tall, i === 4 ? HOT : {}));
    pull(g, block(126, -70, 54, 12), 0, 8);
    pull(g, round(126, -70, 36), 8, 18, HOT);
    pull(g, round(126, -70, 18), 18, 20);
    pull(g, block(126, 60, 54, 12, 62), 0, 8);
    [30, 60, 90].forEach((y) => pull(g, block(126, y, 34, 4, 5), 8, 13));
    [-122, -2].forEach((x) => pull(g, block(x, 94, 56, 12, 30), 0, 8));
  },
};

/** Where the platforms stand, and the road each one takes to the middle. */
const PLACES: Vec2[] = [[262, 214], [1338, 214], [170, 520], [1430, 520], [372, 762], [1228, 762]];

function platform(to: Element, [x, y]: Vec2, picture: string, own: boolean) {
  const g = mk("g", { transform: `translate(${x} ${y})scale(1.62)` }, to);
  pull(g, block(0, 0, 46, 15), -13, -5, { width: 1.5 });
  pull(g, block(0, 0, 40, 13), 0, 13, own ? { ...HOT, width: 1.6 } : { fill: "var(--tile)", edge: "var(--edge)", width: 1.6 });
  const [o, a, b, c] = [P(0, 0, 0), P(1, 0, 0), P(0, 1, 0), P(0, 0, 13)];
  mk("image", { href: picture, x: -25, y: -25, width: 50, height: 50, preserveAspectRatio: "xMidYMid meet", transform: `matrix(${r2(a[0] - o[0])} ${r2(a[1] - o[1])} ${r2(b[0] - o[0])} ${r2(b[1] - o[1])} ${r2(c[0])} ${r2(c[1])})` }, g);
}

/** Moves what's in `g` to the middle and makes it as large as the room allows. */
function center(g: SVGGElement, box: { x: number; y: number; width: number; height: number }) {
  const k = Math.min(ROOM[0] / box.width, ROOM[1] / box.height);
  g.setAttribute("transform", `translate(${r2(MIDDLE[0] - (box.x + box.width / 2) * k)} ${r2(MIDDLE[1] - (box.y + box.height / 2) * k)})scale(${r2(k * 100) / 100})`);
}

async function draw(cover: Cover, pictures: string[], n: number) {
  document.body.className = cover.color;
  document.body.innerHTML = "";
  const svg = mk("svg", { width: W, height: HEIGHT, viewBox: `0 0 ${W} ${HEIGHT}` }, document.body);
  const floor = mk("g", { fill: "none", stroke: "var(--floor)", "stroke-width": 2 }, svg);
  for (let x = -HEIGHT * 2; x < W + HEIGHT * 2; x += 200) mk("path", { d: `M${x} 0L${x + HEIGHT * 2} ${HEIGHT}M${x} 0L${x - HEIGHT * 2} ${HEIGHT}` }, floor);
  const places = PLACES.slice(0, pictures.length);
  for (const [x, y] of places) {
    // Down or up the isometric line first, then along the other one, so every road stays on the grid.
    const side = x < MIDDLE[0] ? 1 : -1;
    const [dx, dy] = [Math.abs(MIDDLE[0] - x), MIDDLE[1] + 40 - y];
    const first = dx / 2 + dy;
    const bend: Vec2 = [x + side * Math.max(0, first), y + Math.max(0, first) / 2];
    mk("path", { d: `M${x} ${y}L${bend.map(r2).join(" ")}L${MIDDLE[0]} ${MIDDLE[1] + 40}`, fill: "none", stroke: "var(--mid)", "stroke-width": 3.4, "stroke-dasharray": "0.1 11", "stroke-linecap": "round" }, svg);
  }
  const g = mk("g", {}, svg);
  const own = OWN[cover.figure];
  if (own) {
    own(g);
    center(g, g.getBBox());
  } else {
    const box = document.createElement("div");
    box.className = "hairline";
    document.body.append(box);
    (H as unknown as Record<string, (el: Element, o: object) => unknown>)[cover.figure]!(box, { theme: "light", intensity: cover.intensity ?? 0.8, play: true });
    await new Promise((r) => setTimeout(r, cover.wait ?? SETTLED));
    const drawn = box.querySelector("svg")!;
    const parts = [...drawn.querySelectorAll<SVGGraphicsElement>("path,circle,ellipse,line,rect,polygon")].filter((el) => getComputedStyle(el).opacity !== "0" && el.getBoundingClientRect().width > 0 && !el.closest("defs,clipPath,mask"));
    const all = parts.filter((el) => { const c = getComputedStyle(el); return c.stroke !== "none" || (c.fill !== "none" && c.fill !== "rgba(0, 0, 0, 0)"); }).map((el) => el.getBoundingClientRect());
    const [l, t] = [Math.min(...all.map((q) => q.left)), Math.min(...all.map((q) => q.top))];
    const [r, b] = [Math.max(...all.map((q) => q.right)), Math.max(...all.map((q) => q.bottom))];
    const k = Math.min(ROOM[0] / (r - l), ROOM[1] / (b - t), 1.7);
    box.style.transform = `translate(${MIDDLE[0] - ((l + r) / 2) * k}px, ${MIDDLE[1] - ((t + b) / 2) * k}px) scale(${k})`;
  }
  const front = mk("svg", { width: W, height: HEIGHT, viewBox: `0 0 ${W} ${HEIGHT}`, class: "front" }, document.body);
  places.map((p, i) => ({ p, i })).sort((a, b) => a.p[1] - b.p[1]).forEach(({ p, i }) => platform(front, p, pictures[i]!, i === 0 && cover.own !== false));
  ([[462, 314], [1138, 314], [1300, 585], [282, 576]] as Vec2[]).forEach((p, i) => visitor(front, p, ids(n * 5 + i * 11 + 1), 0.95));
}
(window as unknown as { draw: typeof draw }).draw = draw;
