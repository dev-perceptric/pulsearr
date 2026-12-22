"use client";

import type { SceneKind } from "./Otto";
import { Empty } from "./ui";

// The first screen of a tool, before there's anything to show (docs/brand.md section 12, Empty states): Otto doing what
// the tool does, a short title ("Connect Stripe to see your MRR"), one line under it and the one button.

export function ToolIntro({ scene, title, lead, action }: { scene: SceneKind; title: string; lead?: string; action?: React.ReactNode }) {
  return (
    <Empty scene={scene} title={title} action={action}>
      {lead}
    </Empty>
  );
}
