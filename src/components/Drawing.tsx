import { Suspense } from "react";
import { isLucide, LucideIcon } from "./AppIcon";
import { OttoShape, type Mood } from "./Otto";

// The drawing on an empty screen: Otto beside a big round token with the tool's sign on it. Each sign is drawn on a
// 24-unit square with round ends. A stored Lucide icon name can stand in for the sign.

export type DrawingKind =
  | "pulse"
  | "revenue"
  | "team"
  | "connect"
  | "records"
  | "people"
  | "files"
  | "emails"
  | "timeline"
  | "dashboards"
  | "activity"
  | "workflow"
  | "settings"
  | "search"
  | "nomatch";

const SIGNS: Record<DrawingKind, React.ReactNode> = {
  pulse: <path d="M2.5 16.5H9L11.5 6l2.2 8.2 1.8-2.7h6" />,
  revenue: <path d="M3 20.5h18M5.5 20.5v-5M10 20.5v-8M14.5 20.5v-6M19 20.5V5" />,
  team: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.5 20.5c.8-3.6 3.4-5.8 6.5-5.8s5.7 2.2 6.5 5.8" />
      <circle cx="17" cy="6.5" r="2.8" />
      <path d="M17.5 12.3c2.3.4 3.7 2.2 4.2 4.7" />
    </>
  ),
  connect: <path d="M9 2.5v5M15 2.5v5M5.5 7.5h13v3.5a6.5 6.5 0 0 1-13 0zM12 17.5v4" />,
  records: <path d="M3 4h18v16H3zM3 9h18M3 14h18M9 4v16" />,
  people: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4.2-6.5 8-6.5s7 2.5 8 6.5" />
    </>
  ),
  files: <path d="M14 3H5v18h14V8zM14 3v5h5M12 17v-6M9.5 13.5 12 11l2.5 2.5" />,
  emails: <path d="M3 5h18v14H3zM3.5 6.5l8.5 6.5 8.5-6.5" />,
  timeline: <path d="M4 4h4v4H4zM4 16h4v4H4zM6 8v8M11 6h10M11 18h10M11 12h6" />,
  dashboards: <path d="M3 3v18h18M7 16v-4M11.5 16V8M16 16v-6M20.5 16V5" />,
  activity: <path d="M2 12.5h4.5l2.5-6 4 12 3-8.5 1.8 2.5H22" />,
  workflow: <path d="M8 2.5h8V8H8zM2.5 16h8v5.5h-8zM13.5 16h8v5.5h-8zM12 8v4M6.5 16v-4h11v4" />,
  settings: (
    <>
      <path d="M20 7h-9M14 17H5" />
      <circle cx="17" cy="17" r="3" />
      <circle cx="7" cy="7" r="3" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  nomatch: <path d="M3 5h18l-7 8.5V20l-4-2v-4.5z" />,
};

// The token's face, edge and sign for each drawing; blue unless the subject has its own color in the sidebar.
const BLUE = ["var(--pulse-blue)", "var(--pulse-blue-deep)", "var(--white)"];
const SUN = ["var(--sun)", "var(--sun-deep)", "var(--sun-ink)"];
const MINT = ["var(--mint)", "var(--mint-deep)", "var(--white)"];
const FACE: Partial<Record<DrawingKind, string[]>> = { revenue: SUN, activity: MINT, connect: MINT, emails: SUN };

export function Drawing({ kind = "pulse", icon, mood, size = 210 }: { kind?: DrawingKind; icon?: string | null; mood?: Mood; size?: number }) {
  const [face, edge, ink] = FACE[kind] ?? BLUE;
  return (
    <svg width={size} height={(size * 200) / 260} viewBox="0 0 260 200" fill="none" aria-hidden="true" className="shrink-0">
      <OttoShape mood={mood ?? (kind === "nomatch" ? "worried" : "wave")} />
      <circle cx="210" cy="156" r="36" fill={edge} />
      <circle cx="210" cy="148" r="36" fill={face} />
      <g transform="translate(189 127) scale(1.75)" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {isLucide(icon) ? (
          <Suspense fallback={null}>
            <LucideIcon name={icon} width={24} height={24} strokeWidth={2.4} style={{ color: ink }} fallback={() => null} />
          </Suspense>
        ) : (
          SIGNS[kind]
        )}
      </g>
    </svg>
  );
}
