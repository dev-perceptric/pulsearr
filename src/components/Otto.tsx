// Otto, the octopus (docs/brand.md, "The app's look"): a small line drawing in ink with three blue hearts. On the
// Overview only his face shows; he waves on first screens and sign-in, cheers good news and looks worried when something
// went wrong. Decoration only: whatever he reacts to is always written next to him.

export type Mood = "wave" | "cheer" | "worried";

const ARMS: Record<Mood, [string, string]> = {
  wave: ["M52 122 Q24 126 14 148", "M142 128 Q182 118 180 72"],
  cheer: ["M58 128 Q18 118 20 72", "M142 128 Q182 118 180 72"],
  worried: ["M58 130 Q34 150 62 158", "M142 130 Q166 150 138 158"],
};

// An arm is a wide ink stroke with a white one on top, which leaves a line on both sides.
const Arm = ({ d }: { d: string }) => (
  <>
    <path d={d} stroke="var(--ink)" strokeWidth="30" />
    <path d={d} stroke="var(--white)" strokeWidth="22" />
  </>
);

const Heart = ({ x, y, k }: { x: number; y: number; k: number }) => <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 4C-2-3-11-2-10 5-9 11-3 14 0 17 3 14 9 11 10 5 11-2 2-3 0 4Z" fill="var(--pulse-blue)" />;

function Eye({ x, mood }: { x: number; mood: Mood }) {
  if (mood === "cheer") return <path d={`M${x - 10} 95Q${x} 81 ${x + 10} 95`} stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />;
  return (
    <>
      <ellipse cx={x} cy="92" rx="7" ry="9" fill="var(--ink)" />
      <circle cx={x + 2.5} cy="88.5" r="2.5" fill="var(--white)" />
      {mood === "worried" ? <path d={x < 100 ? `M${x - 10} 77 ${x + 8} 71` : `M${x - 8} 71 ${x + 10} 77`} stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" /> : null}
    </>
  );
}

function Head({ mood }: { mood: Mood }) {
  return (
    <>
      <path d="M100 18C146 18 168 52 166 90 165 126 140 150 100 150 60 150 35 126 34 90 32 52 54 18 100 18Z" fill="var(--white)" stroke="var(--ink)" strokeWidth="4" />
      <Heart x={113} y={29} k={0.8} />
      <Heart x={133} y={38} k={1} />
      <Heart x={149} y={56} k={0.7} />
      <Eye x={78} mood={mood} />
      <Eye x={122} mood={mood} />
      <ellipse cx="58" cy="109" rx="8" ry="5" fill="var(--sky)" opacity="0.6" />
      <ellipse cx="142" cy="109" rx="8" ry="5" fill="var(--sky)" opacity="0.6" />
      <path d={mood === "worried" ? "M90 119Q100 112 110 119" : mood === "cheer" ? "M86 109Q100 129 114 109" : "M89 110Q100 121 111 110"} stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
    </>
  );
}

/** Otto inside another drawing, on a 200-unit square. */
export function OttoShape({ mood = "wave" }: { mood?: Mood }) {
  const [left, right] = ARMS[mood];
  return (
    <>
      <g strokeLinecap="round">
        <Arm d="M72 138Q66 168 44 180" />
        <Arm d="M128 138Q134 168 156 180" />
        <Arm d={left} />
        <Arm d={right} />
        <Arm d="M84 140Q86 172 72 184" />
        <Arm d="M116 140Q114 172 128 184" />
      </g>
      <Head mood={mood} />
    </>
  );
}

/** `face` draws his head alone, for small sizes. */
export function Otto({ mood = "wave", size = 120, face = false, className = "" }: { mood?: Mood; size?: number; face?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox={face ? "28 12 144 144" : "0 0 200 200"} fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
      {face ? <Head mood={mood} /> : <OttoShape mood={mood} />}
    </svg>
  );
}
