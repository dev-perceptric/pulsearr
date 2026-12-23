// The PulseARR logo in the app: the mark, a P whose bowl is a pulse that grows, and the name in Inter. `primary` (blue mark, ink words)
// on white, `reverse` (all white) on dark. The mark's outline comes from scripts/logo.mjs, and the website draws the same one
// (homepage/draw.ts). How to use it: docs/brand.md section 3.
import { MARK, MARK_SMALL } from "./mark";

type Tone = "reverse" | "primary";

const TONE: Record<Tone, { mark: string; words: string }> = {
  reverse: { mark: "text-white", words: "text-white" },
  primary: { mark: "text-brand", words: "text-ink" },
};
/** Under this height the three beats run together, so the two-beat cut stands in. */
const FULL_FROM = 22;
/** The name's size and the space before it, against the mark's height. */
const WORDS = 0.84;
const GAP = 0.33;

/** The mark alone, by its height: 24px in the app, 16px at the smallest. */
export function LogoMark({ size = 24, tone = "primary", label }: { size?: number; tone?: Tone; label?: string }) {
  const { width, height, d } = size < FULL_FROM ? MARK_SMALL : MARK;
  return (
    <svg width={(size * width) / height} height={size} viewBox={`0 0 ${width} ${height}`} className={`shrink-0 ${TONE[tone].mark}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path fill="currentColor" d={d} />
    </svg>
  );
}

/** The wordmark on its own. */
export function Wordmark({ size = 18, tone = "primary" }: { size?: number; tone?: Tone }) {
  return (
    <span className={`inline-flex items-baseline leading-none font-semibold tracking-[-0.02em] whitespace-nowrap ${TONE[tone].words}`} style={{ fontSize: size }}>
      PulseARR
    </span>
  );
}

/** The lockup: mark on the left, name on the right. Reads as "PulseARR". */
export function Lockup({ size = 24, tone = "primary" }: { size?: number; tone?: Tone }) {
  return (
    <span role="img" aria-label="PulseARR" className="flex items-center" style={{ gap: Math.round(size * GAP) }}>
      <LogoMark size={size} tone={tone} />
      <span aria-hidden="true">
        <Wordmark size={Math.round(size * WORDS)} tone={tone} />
      </span>
    </span>
  );
}
