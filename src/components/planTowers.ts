import { Cam, facing, fit, poly, prism, proj, rings, ringAt, type Vec3 } from "../lib/hairline/iso.ts";
import { spring, stepS } from "../lib/hairline/motion.ts";
import { mk, put, register, solid } from "../lib/hairline/stage.ts";
import { SIZES } from "../lib/plans.ts";

// The drawing on Settings → Plan: one glass tower for each plan size, on Hairline's isometric plates. The picked size
// stands up in blue and fills with what the workspace used this month, so you can see whether it fits. Decoration: the
// same numbers are written beside it.

export type Towers = { picked: number; used: number };
export type TowersActor = { update(o: Towers): void; destroy(): void };

export const TOWERS_BOX = { w: 400, h: 288 };

/** How tall a size stands, on a log scale so 10,000 and 1,000,000 fit in one drawing. */
export const heightOf = (events: number) => 34 + 54 * Math.log10(events / 10_000);
/** How much of a size is used, from 0 (nothing) to 1 (full or over). */
export const fillOf = (used: number, events: number) => Math.min(1, Math.max(0, used / events));

const SIDE = 38;
const STEP = 54;
/** How much of its height a size that isn't picked shows. */
const LOW = 0.5;

export function mountTowers(svg: SVGSVGElement, first: Towers, pick?: (events: number) => void): TowersActor {
  const C = Cam(-32, 0.5, 1);
  const last = (SIZES.length - 1) * STEP + SIDE;
  const corners: Vec3[] = [[-20, -20, -8], [last + 20, -20, -8], [last + 20, SIDE + 20, -8], [-20, SIDE + 20, -8], [last, 0, heightOf(SIZES.at(-1)!.events)]];
  fit(C, corners, TOWERS_BOX.w / 2, TOWERS_BOX.h / 2);
  const P = proj(C);
  const front = facing(C);

  const plinth = solid(mk("g", { class: "la-base" }, svg));
  put(plinth, prism(P, front, ...rings(-20, -20, last + 20, SIDE + 20, 12, 5), -8, 0));

  let now = first;
  // Drawn from the back: the tallest first.
  const towers = SIZES.map((size, i) => ({ size, i }))
    .reverse()
    .map(({ size, i }) => {
      const x = i * STEP;
      const g = mk("g", { class: pick ? "la-tower la-press" : "la-tower" }, svg);
      const body = solid(g);
      const water = solid(mk("g", { class: "la-water" }, g));
      const glass = mk("path", { class: "la-glass" }, g);
      const lid = mk("path", { class: "la-glass" }, g);
      const t = {
        size,
        g,
        body,
        water,
        glass,
        lid,
        outer: rings(x, 0, x + SIDE, SIDE, 7, 4),
        inner: rings(x + 5, 5, x + SIDE - 5, SIDE - 5, 5, 3),
        // From flat, one after another.
        tall: spring(0, { k: 120, c: 13, eps: 0.05 }),
        fill: spring(0, { k: 50, c: 12, eps: 0.002 }),
        wait: 0.12 + i * 0.07,
        over: false,
      };
      g.addEventListener("pointerenter", () => {
        t.over = true;
        loop.wake();
      });
      g.addEventListener("pointerleave", () => {
        t.over = false;
        loop.wake();
      });
      if (pick) g.addEventListener("click", () => pick(size.events));
      return t;
    });

  const loop = register(svg, (dt) => {
    let moving = false;
    for (const t of towers) {
      const on = t.size.events === now.picked;
      const full = heightOf(t.size.events);
      if (t.wait > 0 && dt > 0) t.wait -= dt;
      t.tall.t = t.wait > 0 ? 4 : (on ? full : full * LOW) + (t.over && !on ? 8 : 0);
      t.fill.t = on && t.wait <= 0 ? fillOf(now.used, t.size.events) : 0;
      const a = stepS(t.tall, dt);
      const b = stepS(t.fill, dt);
      moving = a || b || t.wait > 0 || moving;
      const h = Math.max(2, t.tall.x);
      put(t.body, prism(P, front, ...t.outer, 0, h));
      const level = Math.min(1, Math.max(0, t.fill.x)) * (h - 5);
      const wet = on && level > 1;
      t.water.g.parentElement!.style.display = wet ? "" : "none";
      if (wet) put(t.water, prism(P, front, ...t.inner, 0, level));
      // The glass in front of the water: the edge again, with nothing inside it.
      t.glass.setAttribute("d", on ? prism(P, front, t.outer[0], null, 0, h).sil : "");
      t.lid.setAttribute("d", on ? poly(ringAt(P, t.outer[0], h)) : "");
      t.g.classList.toggle("la-picked", on);
      t.g.classList.toggle("la-over", on && now.used > t.size.events);
    }
    return moving;
  });

  return {
    update(o) {
      now = o;
      loop.wake();
    },
    destroy() {
      loop.unregister();
      svg.replaceChildren();
    },
  };
}
