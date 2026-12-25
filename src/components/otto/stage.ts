import type { Vec2 } from "../../lib/hairline/iso.ts";
import { reducedMotion } from "../../lib/hairline/motion.ts";
import { mk, register } from "../../lib/hairline/stage.ts";
import { otto, type Mood } from "./rig.ts";
import { SCENES, type SceneKind } from "./scenes.ts";

// Puts Otto on a page: a whole scene, or his face alone. Both share one frame loop, which sleeps while they're off
// screen, and both hold still for people who asked for less motion. He looks at the pointer when it comes near, and
// pressing him makes him hop.

export type Actor = { update(o: { level?: number | null; done?: boolean; mood?: Mood }): void; destroy(): void };

export const SCENE_BOX = { x: 40, y: 34, w: 320, h: 288 };
export const FACE_BOX = { x: 28, y: 12, w: 144, h: 144 };

/** Where the pointer is, in the drawing's units, and whether it's over it. `view` is read each time, so it can change. */
export function pointer(svg: SVGSVGElement, view: { x: number; y: number; w: number; h: number }, on: (p: Vec2 | null, inside: boolean) => void): () => void {
  let left = 0;
  const move = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    const p: Vec2 = [view.x + ((e.clientX - r.left) / r.width) * view.w, view.y + ((e.clientY - r.top) / r.height) * view.h];
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    on(p, inside);
    clearTimeout(left);
    // He goes back to what he was doing once it rests.
    left = window.setTimeout(() => on(null, false), 2600);
  };
  const out = () => on(null, false);
  window.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", out);
  return () => {
    clearTimeout(left);
    window.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", out);
  };
}

export function mountScene(svg: SVGSVGElement, kind: SceneKind, first: { level?: number | null; done?: boolean } = {}): Actor {
  const back = mk("g", {}, svg);
  const middle = mk("g", {}, svg);
  const front = mk("g", {}, svg);
  const play = SCENES[kind]({ back, front });
  const o = otto(middle, play.otto);
  const now = { level: first.level ?? null, done: first.done ?? false };
  let t = 0;
  let ptr: Vec2 | null = null;
  let inside = false;
  let poked = 0;
  // Scenes with something to do keep their eyes on it, unless the pointer is right there.
  const idle = kind === "hello" || kind === "won";
  const loop = register(svg, (dt) => {
    const still = reducedMotion();
    t += dt;
    poked = Math.max(0, poked - dt);
    const ask = play.tick({ dt, t: still ? play.rest : t, still, ptr: inside ? ptr : null, level: now.level, done: now.done });
    if (ptr && !still && kind !== "quiet" && (idle || (inside && kind !== "search"))) ask.look = ptr;
    if (poked > 0) {
      ask.mood = "cheer";
      ask.look = ptr;
    }
    return o.tick(dt, t, ask);
  });
  const press = () => {
    if (reducedMotion()) return;
    poked = 1.1;
    o.bounce(1);
    loop.wake();
  };
  svg.addEventListener("pointerdown", press);
  const forget = pointer(svg, SCENE_BOX, (p, i) => {
    ptr = p;
    inside = i;
  });
  return {
    update(next) {
      if (next.level !== undefined) now.level = next.level;
      if (next.done !== undefined && next.done !== now.done) {
        now.done = next.done;
        if (next.done) o.bounce(0.8);
      }
      loop.wake();
    },
    destroy() {
      forget();
      svg.removeEventListener("pointerdown", press);
      loop.unregister();
      svg.replaceChildren();
    },
  };
}

/** His face alone, small: it turns to the pointer, blinks now and then, and otherwise rests. */
export function mountFace(svg: SVGSVGElement, mood: Mood): Actor {
  const o = otto(svg, { x: 100, y: 166, scale: 1, face: true });
  let now = mood;
  let ptr: Vec2 | null = null;
  let t = 0;
  let timer = 0;
  const loop = register(svg, (dt) => {
    t += dt;
    // The pointer is far from a face this small, so its pull is softened.
    const look: Vec2 | null = ptr ? [100 + (ptr[0] - 100) * 0.12, 90 + (ptr[1] - 90) * 0.12] : null;
    return o.tick(dt, t, { mood: now, look: reducedMotion() ? null : look });
  });
  const again = () => {
    timer = window.setTimeout(() => {
      if (!document.hidden && !reducedMotion()) {
        o.blink();
        loop.wake();
      }
      again();
    }, 2600 + Math.random() * 3600);
  };
  again();
  const forget = pointer(svg, FACE_BOX, (p) => {
    ptr = p;
    loop.wake();
  });
  return {
    update(next) {
      if (next.mood) now = next.mood;
      loop.wake();
    },
    destroy() {
      clearTimeout(timer);
      forget();
      loop.unregister();
      svg.replaceChildren();
    },
  };
}
