"use client";

import { useEffect, useRef, useState } from "react";
import { lerp } from "@/lib/hairline/iso";
import { EASE_LIFT } from "@/lib/hairline/motion";

type IconType = (p: { size?: number; className?: string }) => React.ReactNode;

/** The top of a settings page: what it's about, in one line or two, beside a drawing that answers the pointer. `below`
 *  is a row under both. */
export function SettingsTop({ title, line, badge, action, art, below }: { title: React.ReactNode; line?: React.ReactNode; badge?: React.ReactNode; action?: React.ReactNode; art: React.ReactNode; below?: React.ReactNode }) {
  return (
    <section className="card rise">
      <div className="flex items-center gap-2 pl-4 md:gap-6 md:pl-5">
        <div className="min-w-0 flex-1 space-y-2 py-5">
          <h2 className="text-title wrap-anywhere text-ink">{title}</h2>
          {badge ? <p>{badge}</p> : null}
          {line ? <p className="wrap-break-word text-muted">{line}</p> : null}
          {action ? <div className="pt-2">{action}</div> : null}
        </div>
        {art}
      </div>
      {below ? <div className="border-t border-line px-4 py-5 md:px-5">{below}</div> : null}
    </section>
  );
}

/** The size of a drawing in `SettingsTop`. */
export const ART = "w-36 shrink-0 sm:w-56 md:mr-4 md:w-64";

/** A part of a settings page: its icon and title, one short line under it, actions on the right, then its content. */
export function SettingsSection({ title, sub, icon: Icon, action, danger = false, children }: { title: React.ReactNode; sub?: string; icon?: IconType; action?: React.ReactNode; danger?: boolean; children?: React.ReactNode }) {
  return (
    <section className="draw-in">
      <div className={`flex flex-wrap items-center gap-3 ${children ? "mb-4" : ""}`}>
        <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
          {Icon ? (
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-md ${danger ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand"}`}>
              <Icon size={20} />
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <h2 className={`text-lead wrap-break-word ${danger ? "text-danger" : ""}`}>{title}</h2>
            {sub ? <p className="wrap-break-word text-muted">{sub}</p> : null}
          </div>
        </div>
        {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** A number that rolls to its new value in half a second. It always ends on the exact one. */
export function Rolling({ value, format }: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const at = useRef(value);
  useEffect(() => {
    const from = at.current;
    if (from === value) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const p = still ? 1 : Math.min(1, Math.max(0, (now - start) / 500));
      at.current = p === 1 ? value : Math.round(lerp(from, value, EASE_LIFT(p)));
      setShown(at.current);
      if (p < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}
