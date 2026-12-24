"use client";

import { useShell } from "@/components/AppShell";
import { filterKey, type Filters } from "@/components/breakdownState";
import { HoverTip } from "@/components/Floating";
import { hourText, WEEKDAYS } from "@/components/pagesState";
import { LoadError } from "@/components/StripeGate";
import { CardHead, useHeld, useLoad } from "@/components/ui";
import { loadHours } from "@/components/visitors";
import { fmtNum, myTimeZone } from "@/lib/format";
import type { Range } from "@/lib/ranges";

/** When visits start, by weekday and hour, on the clock of whoever is looking. Nothing until there are visits. */
export function BusyHours({ range, site, filters }: { range: Range; site: string | null; filters: Filters }) {
  const { sb, workspace } = useShell();
  const tz = myTimeZone();
  const key = `hours:${workspace.id}:${range.from}:${range.to}:${tz}:${site ?? ""}:${filterKey(filters)}`;
  const { data, error, reload } = useLoad(() => loadHours(sb, workspace.id, range, tz, site, filters), key, key);
  const [held, stale] = useHeld(data, workspace.id);
  if (error && !data) return <LoadError message={error} onRetry={reload} />;
  if (!held?.busiest) return null;
  return (
    <section className={`card ${stale ? "stale" : ""}`} aria-labelledby="hours-title" aria-busy={stale}>
      <CardHead id="hours-title" title={`Busiest: ${held.busiest}`}>
        <p className="text-muted">Visits, in your time</p>
      </CardHead>
      <div className="relative p-4 md:p-5">
        <table className="w-full table-fixed border-separate border-spacing-px">
          <thead>
            <tr>
              <td className="w-9 md:w-24" />
              {[0, 6, 12, 18].map((h) => (
                <th key={h} colSpan={6} scope="colgroup" className="pb-1 text-left text-small font-normal text-muted">
                  {hourText(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {held.grid.map((hours, d) => (
              <tr key={d}>
                <th scope="row" className="text-left text-small font-normal text-muted">
                  <span className="md:hidden" aria-hidden="true">{WEEKDAYS[d]!.slice(0, 3)}</span>
                  <span className="max-md:sr-only">{WEEKDAYS[d]}</span>
                </th>
                {hours.map((n, h) => (
                  <td key={h} className="h-6 rounded-xs p-0" style={{ background: n ? `color-mix(in srgb, var(--visits) ${Math.round(12 + (88 * n) / held.max)}%, var(--white))` : "var(--paper)" }}>
                    <span className="sr-only">{`${hourText(h)}: ${fmtNum(n)}`}</span>
                    <HoverTip text={`${WEEKDAYS[d]}, ${hourText(h)}: ${fmtNum(n)} ${n === 1 ? "visit" : "visits"}`} placement="top" delay={0} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
