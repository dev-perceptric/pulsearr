import { FACES, type Alias, type Shape } from "./critters";

/** The face of someone who hasn't signed in. Their made-up name is always written next to it. */
export function Critter({ who, size = 32 }: { who: Alias; size?: number }) {
  const fill: Record<Shape["fill"], string> = { fur: `var(--fur-${who.coat})`, back: `var(--coat-${who.coat})`, white: "var(--white)", ink: "var(--ink)", none: "none" };
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="tile-round shrink-0" style={{ background: `var(--coat-${who.coat})` }}>
      {FACES[who.animal].map(({ tag: Tag, at, fill: f, line }, i) => (
        <Tag key={i} {...at} fill={fill[f]} {...(line ? { stroke: "var(--ink)", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" } : null)} />
      ))}
    </svg>
  );
}
