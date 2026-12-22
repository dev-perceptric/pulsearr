import type { BreakdownRow } from "@/components/breakdownState";
import { countryPoint, landDots, ROWS, STEP, TOP } from "@/lib/world";

// Land as dots, and a bubble per country: bigger for more visitors, full blue where someone started paying. The list below
// says the same in words and numbers, so the map is only a picture.

const W = 360 / STEP;
const LAND = landDots()
  .map(([c, r]) => `M${c + 0.5} ${r + 0.5}h0`)
  .join("");

export function WorldMap({ rows }: { rows: BreakdownRow[] }) {
  const most = Math.max(1, ...rows.map((r) => r.visitors ?? 0));
  const spots = rows
    .flatMap((r) => {
      const at = r.value ? countryPoint(r.value) : null;
      if (!at || (!r.visitors && !r.new_mrr)) return [];
      const [x, y] = [(at[1] + 180) / STEP, (TOP - at[0]) / STEP];
      return y > 0 && y < ROWS ? [{ code: r.value!, x, y, size: 1.1 + 3.2 * Math.sqrt((r.visitors ?? 0) / most), paid: r.new_mrr > 0 }] : [];
    })
    .sort((a, b) => b.size - a.size);
  return (
    <svg viewBox={`0 0 ${W} ${ROWS}`} className="my-auto block h-auto w-full" aria-hidden="true">
      <path d={LAND} fill="none" stroke="var(--line-strong)" strokeWidth={0.62} strokeLinecap="round" />
      {spots.map((s) => (
        <circle key={s.code} cx={s.x} cy={s.y} r={s.size} fill={s.paid ? "var(--pulse-blue)" : "var(--visits)"} stroke="var(--white)" strokeWidth={0.5} />
      ))}
    </svg>
  );
}
