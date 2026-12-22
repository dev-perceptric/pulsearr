// The PulseARR logo in the app: a rounded blue tile holding one pulse line that runs flat, beats once and ends higher,
// and the wordmark in Nunito's heaviest weight. `primary` (blue tile, blue words) on white, `reverse` (white tile, white
// words) on dark. The website and emails still use the logo in docs/brand.md section 3.

type Tone = "reverse" | "primary";

const TILE: Record<Tone, { tile: string; line: string; words: string }> = {
  reverse: { tile: "var(--white)", line: "var(--pulse-blue)", words: "text-white" },
  primary: { tile: "var(--pulse-blue)", line: "var(--white)", words: "text-brand" },
};

/** The mark alone on its tile: 24px in the app, 16px at the smallest. */
export function LogoMark({ size = 24, tone = "primary", label }: { size?: number; tone?: Tone; label?: string }) {
  const c = TILE[tone];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <rect width="24" height="24" rx="7" style={{ fill: c.tile }} />
      <path d="M4 16H8.7L11.3 6l2.3 8.2 1.8-2.7H20" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: c.line }} />
    </svg>
  );
}

/** The wordmark on its own. */
export function Wordmark({ size = 18, tone = "primary" }: { size?: number; tone?: Tone }) {
  return (
    <span className={`inline-flex items-baseline font-display leading-none font-black tracking-[-0.02em] whitespace-nowrap ${TILE[tone].words}`} style={{ fontSize: size }}>
      PulseARR
    </span>
  );
}

/** The lockup: mark on the left, wordmark on the right, a gap a third of the mark's width. Reads as "PulseARR". */
export function Lockup({ size = 24, tone = "primary" }: { size?: number; tone?: Tone }) {
  return (
    <span role="img" aria-label="PulseARR" className="flex items-center" style={{ gap: size / 3 }}>
      <LogoMark size={size} tone={tone} />
      <span aria-hidden="true">
        <Wordmark size={Math.round(size * 0.95)} tone={tone} />
      </span>
    </span>
  );
}
