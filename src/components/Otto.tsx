"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { Mood } from "./otto/rig";
import type { SceneKind } from "./otto/scenes";
import { FACE_BOX, mountFace, mountScene, SCENE_BOX, type Actor } from "./otto/stage";

// Otto, the octopus (docs/brand.md, "Otto"). `Otto` is his face, for beside a sentence; `Scene` is all of him doing
// something, for a screen with nothing to show yet and for each step of a setup. Decoration only: whatever he reacts to
// is always written next to him.

export type { Mood, SceneKind };

const useMount = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** He's decoration: if drawing him ever fails, the screen carries on without him. */
function safely(mount: () => Actor): Actor | null {
  try {
    return mount();
  } catch (e) {
    console.error("Otto:", e instanceof Error ? e.message : e);
    return null;
  }
}
const boxOf = (b: { x: number; y: number; w: number; h: number }) => `${b.x} ${b.y} ${b.w} ${b.h}`;

export function Otto({ mood = "calm", size = 44, className = "" }: { mood?: Mood; size?: number; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const actor = useRef<Actor | null>(null);
  useMount(() => {
    if (!svg.current) return;
    const el = svg.current;
    const a = safely(() => mountFace(el, mood));
    actor.current = a;
    return () => a?.destroy();
  }, []);
  useMount(() => {
    actor.current?.update({ mood });
  }, [mood]);
  return <svg ref={svg} width={size} height={size} viewBox={boxOf(FACE_BOX)} aria-hidden="true" className={`la shrink-0 ${className}`} />;
}

/** `level` (0 to 1) and `done` move a setup's scene along; without them it plays its own loop. `size` is its width,
 *  or a class sets it. */
export function Scene({ kind, size, level = null, done = false, className = "" }: { kind: SceneKind; size?: number; level?: number | null; done?: boolean; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const actor = useRef<Actor | null>(null);
  useMount(() => {
    if (!svg.current) return;
    const el = svg.current;
    const a = safely(() => mountScene(el, kind, { level, done }));
    actor.current = a;
    return () => a?.destroy();
  }, [kind]);
  useMount(() => {
    actor.current?.update({ level, done });
  }, [level, done]);
  return <svg ref={svg} viewBox={boxOf(SCENE_BOX)} aria-hidden="true" className={`la h-auto max-w-full shrink-0 ${className}`} style={{ ...(size ? { width: size } : null), aspectRatio: `${SCENE_BOX.w} / ${SCENE_BOX.h}` }} />;
}
