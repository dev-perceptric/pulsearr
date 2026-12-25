"use client";

import { useEffect, useRef } from "react";
import { mountOcean } from "./ocean/sea";

// Otto's sea (docs/brand.md, "The sea"): it fills the box it's in. Decoration only, so it's hidden from screen readers,
// and if drawing it ever fails the screen carries on without it.

export function Ocean({ className = "" }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!svg.current) return;
    try {
      return mountOcean(svg.current);
    } catch (e) {
      console.error("Ocean:", e instanceof Error ? e.message : e);
    }
  }, []);
  return <svg ref={svg} aria-hidden="true" className={`sea ${className}`} />;
}
