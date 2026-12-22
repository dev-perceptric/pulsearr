// Otto, the octopus (docs/brand.md, "The app's look"): three hearts, eight arms, drawn flat in coral. He waves on first
// screens and sign-in, cheers good news and looks worried when something went wrong. Decoration only: whatever he
// reacts to is always written next to him.

export type Mood = "wave" | "cheer" | "worried";

const ARMS: Record<Mood, [string, string]> = {
  wave: ["M58 130 Q30 140 20 164", "M142 128 Q182 118 180 72"],
  cheer: ["M58 128 Q18 118 20 72", "M142 128 Q182 118 180 72"],
  worried: ["M58 130 Q34 150 62 158", "M142 130 Q166 150 138 158"],
};

const Arm = ({ d, back = false, w = 23 }: { d: string; back?: boolean; w?: number }) => <path d={d} fill="none" stroke={back ? "var(--coral-deep)" : "var(--coral)"} strokeWidth={w} strokeLinecap="round" />;

const Heart = ({ x, y, k }: { x: number; y: number; k: number }) => <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 4C-2-3-11-2-10 5-9 11-3 14 0 17 3 14 9 11 10 5 11-2 2-3 0 4Z" fill="var(--coral-deep)" />;

function Eye({ x, look, mood }: { x: number; look: number; mood: Mood }) {
  if (mood === "cheer") return <path d={`M${x - 14} 96Q${x} 76 ${x + 14} 96`} fill="none" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" />;
  const low = mood === "worried" ? 4 : 0;
  return (
    <>
      <ellipse cx={x} cy="90" rx="19" ry="21" fill="var(--white)" />
      <ellipse cx={x + look} cy={92 + low} rx="10.5" ry="12" fill="var(--ink)" />
      <circle cx={x + look + 4} cy={87 + low} r="4" fill="var(--white)" />
      {low ? <path d={x < 100 ? `M${x - 20} 76 ${x + 20} 68` : `M${x - 20} 68 ${x + 20} 76`} stroke="var(--coral)" strokeWidth="13" strokeLinecap="round" /> : null}
    </>
  );
}

/** Otto inside another drawing, on a 200-unit square. */
export function OttoShape({ mood = "wave" }: { mood?: Mood }) {
  const [left, right] = ARMS[mood];
  return (
    <>
      <Arm back d="M72 138Q66 168 44 180" />
      <Arm back d="M128 138Q134 168 156 180" />
      <Arm back w={16} d="M94 140 91 183" />
      <Arm back w={16} d="M106 140 109 183" />
      <Arm d={left} />
      <Arm d={right} />
      <Arm d="M84 140Q86 172 72 186" />
      <Arm d="M116 140Q114 172 128 186" />
      <path d="M100 18C146 18 168 52 166 90 165 126 140 150 100 150 60 150 35 126 34 90 32 52 54 18 100 18Z" fill="var(--coral)" />
      <path d="M52 62Q60 38 84 32" fill="none" stroke="var(--blush)" strokeWidth="9" strokeLinecap="round" />
      <Heart x={113} y={29} k={0.8} />
      <Heart x={133} y={38} k={1} />
      <Heart x={149} y={56} k={0.7} />
      <Eye x={76} look={3} mood={mood} />
      <Eye x={124} look={-3} mood={mood} />
      <ellipse cx="54" cy="115" rx="9" ry="6" fill="var(--blush)" />
      <ellipse cx="146" cy="115" rx="9" ry="6" fill="var(--blush)" />
      {mood === "cheer" ? (
        <>
          <path d="M84 111H116Q114 133 100 133 86 133 84 111Z" fill="var(--ink)" />
          <path d="M91 126Q100 118 109 126 105 133 100 133 95 133 91 126Z" fill="var(--blush)" />
        </>
      ) : (
        <path d={mood === "worried" ? "M91 119Q100 114 109 119" : "M88 114Q100 126 112 114"} fill="none" stroke="var(--ink)" strokeWidth="5.5" strokeLinecap="round" />
      )}
    </>
  );
}

export function Otto({ mood = "wave", size = 120, className = "" }: { mood?: Mood; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none" aria-hidden="true" className={`shrink-0 ${className}`}>
      <OttoShape mood={mood} />
    </svg>
  );
}
