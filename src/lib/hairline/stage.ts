// From Hairline (https://github.com/lucasmarkes/hairline), MIT, copyright (c) 2026 Lucas Marques: see
// THIRD_PARTY_NOTICES.md. One frame loop for every drawing, asleep off screen, and the only reduced-motion query.

import type { PrismPaths } from "./iso.ts";
import { setReducedMotion } from "./motion.ts";

/* ---------- svg ---------- */

const NS = "http://www.w3.org/2000/svg";
export type Attrs = Record<string, string | number>;

/** One svg element, with its attributes, appended to `parent` when there is one. */
export function mk<K extends keyof SVGElementTagNameMap>(tag: K, attrs?: Attrs | null, parent?: Element | null): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  if (parent) parent.appendChild(e);
  return e;
}

/** A solid's two paths in one group: the silhouette (`.sil`) and its crease (`.nf.lo`). */
export type Solid = { g: SVGGElement; sil: SVGPathElement; cr: SVGPathElement };
export function solid(parent: Element): Solid {
  const g = mk("g", {}, parent);
  return { g, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) };
}
/** Writes a prism's paths into a solid. */
export const put = (el: Solid, s: PrismPaths) => { el.sil.setAttribute("d", s.sil); el.cr.setAttribute("d", s.crease); };

/* ---------- one loop, asleep offscreen ---------- */

/** A figure's frame: dt in seconds (capped at 50ms), now in ms. Returns whether it wants another frame. */
export type Tick = (dt: number, now: number) => boolean | void;
export type Loop = {
  /** Ask for frames again after input; the loop runs until the tick returns false. */
  wake(): void;
  /** Leave the loop and the observer. Idempotent. */
  unregister(): void;
};
type Board = { stage: Element; tick: Tick; vis: boolean; awake: boolean };

let boards: Board[] = [];
/** The boards on each stage: a figure's engine and, under play, its tour share one stage. */
const byStage = new Map<Element, Set<Board>>();
let raf = 0, last = 0;
let io: IntersectionObserver | null = null;
let rm: MediaQueryList | null = null;

function frame() {
  /* one clock for every figure: rAF's own timestamp can trail performance.now() by seconds in a frame that loaded late, and figures stamp events with performance.now() */
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  let any = false;
  for (const b of boards.slice()) if (b.vis && b.awake) {
    /* a tick that throws, or a handler the tour calls from one, sleeps alone: the error is reported as uncaught and every other board keeps its frames */
    try { b.awake = !!b.tick(dt, now); } catch (err) { b.awake = false; setTimeout(() => { throw err; }); }
    any = any || b.awake;
  }
  raf = any ? requestAnimationFrame(frame) : 0;
}

function wake(b: Board) {
  b.awake = true;
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
}

const onMotion = () => { setReducedMotion(!!rm?.matches); boards.forEach(wake); };

/** The observer and the media query exist while at least one figure is registered. */
function start() {
  if (io) return;
  io = new IntersectionObserver((es) => {
    for (const e of es) {
      const set = byStage.get(e.target);
      if (!set) continue;
      for (const b of set) {
        b.vis = e.isIntersecting;
        if (b.vis) wake(b);
      }
    }
  }, { rootMargin: "80px" });
  rm = matchMedia("(prefers-reduced-motion: reduce)");
  setReducedMotion(rm.matches);
  rm.addEventListener("change", onMotion);
}

function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  io?.disconnect(); io = null;
  rm?.removeEventListener("change", onMotion); rm = null;
}

/**
 * Joins the shared loop. The tick runs once now, so the figure is drawn
 * before it is ever on screen, then on every frame while its stage is within
 * 80px of the viewport and it keeps returning true. Offscreen it sleeps.
 */
export function register(stage: Element, tick: Tick): Loop {
  start();
  const b: Board = { stage, tick, vis: false, awake: true };
  boards.push(b);
  const peers = byStage.get(stage);
  if (peers) {
    /* a stage already watched: the new board takes its peers' visibility, since the observer will not speak again until it changes */
    for (const p of peers) b.vis = p.vis;
    peers.add(b);
    if (b.vis) wake(b);
  } else {
    byStage.set(stage, new Set([b]));
    io!.observe(stage);
  }
  tick(0, performance.now());
  let gone = false;
  return {
    wake: () => { if (!gone) wake(b); },
    unregister: () => {
      if (gone) return;
      gone = true;
      boards = boards.filter((x) => x !== b);
      const set = byStage.get(stage);
      if (set) {
        set.delete(b);
        if (!set.size) {
          byStage.delete(stage);
          io?.unobserve(stage);
        }
      }
      if (!boards.length) stop();
    },
  };
}
