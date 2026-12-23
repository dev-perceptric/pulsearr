"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { FigureKind } from "./figures";
import { mountTowers, TOWERS_BOX, type TowersActor } from "./planTowers";

// The drawings at the top of each settings page (docs/brand.md, "Drawings in settings"). They move once when the page
// opens, then answer the pointer. Decoration: what they stand for is written beside them.

const useMount = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** How long a figure moves by itself before it rests. */
const SHOW_MS = 7000;
const failed = (e: unknown) => console.error("Figure:", e instanceof Error ? e.message : e);

/** One of Hairline's own figures. Its file loads after the page, and its box is there from the start. */
export function Figure({ kind, className = "" }: { kind: FigureKind; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop = () => {};
    let gone = false;
    import("./figures")
      .then(({ FIGURES }) => {
        if (gone || !box.current) return;
        const figure = FIGURES[kind](box.current, { play: true, intensity: 0.7, theme: "light" });
        const rest = setTimeout(() => figure.update({ play: false }), SHOW_MS);
        stop = () => {
          clearTimeout(rest);
          figure.destroy();
        };
      })
      .catch(failed);
    return () => {
      gone = true;
      stop();
    };
  }, [kind]);
  return (
    <div aria-hidden="true" className={className}>
      <div ref={box} className="figure" />
    </div>
  );
}

/** The plan sizes as towers: the picked one stands up and fills with `used` events. Pressing one picks it. */
export function PlanTowers({ picked, used, onPick, className = "" }: { picked: number; used: number; onPick?: (events: number) => void; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const actor = useRef<TowersActor | null>(null);
  const press = useRef(onPick);
  const canPick = !!onPick;
  useMount(() => {
    press.current = onPick;
  });
  useMount(() => {
    if (!svg.current) return;
    try {
      actor.current = mountTowers(svg.current, { picked, used }, canPick ? (n) => press.current?.(n) : undefined);
    } catch (e) {
      failed(e);
    }
    return () => {
      actor.current?.destroy();
      actor.current = null;
    };
    // Mounts once: new numbers reach it through the effect below.
  }, [canPick]);
  useMount(() => actor.current?.update({ picked, used }), [picked, used]);
  return <svg ref={svg} viewBox={`0 0 ${TOWERS_BOX.w} ${TOWERS_BOX.h}`} aria-hidden="true" className={`la h-auto ${className}`} />;
}
