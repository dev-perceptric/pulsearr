"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { optionFrom } from "@/components/customerState";
import { HoverTip } from "@/components/Floating";
import { StripeLogo } from "@/components/Marks";
import { loadCohorts, setQuery, useSources } from "@/components/revenue";
import { dashboardState, lastSynced } from "@/components/sourceState";
import { LoadError, StripeGate } from "@/components/StripeGate";
import { CardHead, Empty, Loading, Page, Segmented, TABLE, Td, Th, useHeld, useLoad, WIDE } from "@/components/ui";
import { axisDate, periodLabel } from "@/lib/chart";
import { averageRetention, retained, type Cohort, type CohortBy } from "@/lib/cohorts";
import { fmtAgo, fmtMoney, fmtNum, fmtPercent, fromMinor } from "@/lib/format";
import { addMonths } from "@/lib/ranges";

// Cohorts (docs/m2-plan.md section 2): one row per month customers joined, and how much of the group is left at the end
// of each month after, by customers or by MRR. The deeper the blue, the more is left.

const BY: { value: CohortBy; label: string }[] = [
  { value: "customers", label: "Customers" },
  { value: "mrr", label: "MRR" },
];
// The first is the one an address without ?months= opens.
const MONTHS: { value: "6" | "12" | "24"; label: string }[] = [
  { value: "12", label: "12 months" },
  { value: "6", label: "6 months" },
  { value: "24", label: "24 months" },
];
const IN_ORDER = [...MONTHS].sort((a, b) => Number(a.value) - Number(b.value));

export function CohortsScreen() {
  const { sb, workspace } = useShell();
  const src = useSources(sb, workspace.id);
  const live = src.data ? dashboardState(src.data.sources) === "live" : false;
  const query = useSearchParams();
  const [by, setBy] = useState<CohortBy>(() => optionFrom(query.toString(), "by", BY));
  const [months, setMonths] = useState(() => optionFrom(query.toString(), "months", MONTHS));
  const key = `cohorts:${workspace.id}:${live}:${months}`;
  const load = useLoad(async () => (live ? loadCohorts(sb, workspace.id, Number(months)) : null), key, key);
  const [held, stale] = useHeld(load.data, workspace.id);
  const data = stale && load.error ? null : held;
  return (
    <Page
      title="Cohorts"
      toolbar={
        live ? (
          <>
            <Segmented
              label="Retention by"
              value={by}
              options={BY}
              onChange={(v) => {
                setBy(v);
                setQuery("by", v === "customers" ? null : v);
              }}
            />
            <Segmented
              label="Months"
              value={months}
              options={IN_ORDER}
              onChange={(v) => {
                setMonths(v);
                setQuery("months", v === "12" ? null : v);
              }}
            />
          </>
        ) : undefined
      }
    >
      <StripeGate src={src} scene="chart" title="Connect Stripe to see who stays" skeleton={<Loading />}>
        {({ currency, sources }) =>
          !data ? (
            load.error ? (
              <LoadError message={load.error} onRetry={load.reload} />
            ) : (
              <Loading />
            )
          ) : !data.length ? (
            <Empty scene="waiting" title="No new customers in these months" />
          ) : (
            <HeatMap cohorts={data} by={by} currency={currency.toUpperCase()} synced={lastSynced(sources)} stale={stale} />
          )
        }
      </StripeGate>
    </Page>
  );
}

/** Eight steps from ice to pulse blue. The number turns white at the step where white reads better than ink (4.5:1 or
 *  more on every step). Anything past 100% takes the last one. */
function shade(share: number) {
  const step = Math.round(Math.min(1, Math.max(0, share)) * 8);
  return { background: `color-mix(in srgb, var(--pulse-blue) ${step * 12.5}%, var(--ice))`, color: step >= 6 ? "var(--white)" : "var(--ink)" };
}

function HeatMap({ cohorts, by, currency, synced, stale }: { cohorts: Cohort[]; by: CohortBy; currency: string; synced: string | null; stale: boolean }) {
  const amount = (n: number) => (by === "mrr" ? fmtMoney(fromMinor(n, currency), currency) : fmtNum(n));
  const average = averageRetention(cohorts, by);
  const total = cohorts.reduce((s, c) => s + c[by], 0);
  const cell = "h-12 min-w-16 border-r border-b border-white px-2 text-center text-body";
  return (
    <section className={`${WIDE} card ${stale ? "stale" : ""}`} aria-labelledby="cohort-title" aria-busy={stale}>
      <CardHead id="cohort-title" title={by === "mrr" ? "MRR retained" : "Customers retained"}>
        <p className="text-muted max-md:w-full">Months since they joined</p>
      </CardHead>
      {/* relative: the words for screen readers in each cell scroll with the table instead of widening the page. */}
      <div className="relative overflow-x-auto">
        <table className={TABLE}>
          <thead>
            <tr>
              <Th className="min-w-24">Joined</Th>
              <Th className="min-w-24 text-right">{by === "mrr" ? "New MRR" : "Customers"}</Th>
              {average.map((_, i) => (
                <Th key={i} className="text-center!">
                  {i}
                </Th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <Td className="font-medium">All</Td>
              <Td className="num text-right font-medium">{amount(total)}</Td>
              {average.map((v, i) => (
                <Td key={i} className="num text-center font-medium">
                  {fmtPercent(v)}
                </Td>
              ))}
            </tr>
            {cohorts.map((c) => (
              <tr key={c.month}>
                <Td className="num whitespace-nowrap">{axisDate(c.month, "month")}</Td>
                <Td className="num text-right text-muted">{amount(c[by])}</Td>
                {average.map((_, i) => {
                  const share = retained(c, i, by);
                  if (share == null) return <td key={i} className={cell} />;
                  const tip = `${periodLabel(addMonths(c.month, i), "month")}${c.cells[i]!.partial ? ", so far" : ""}: ${amount(c.cells[i]![by])} of ${amount(c[by])}`;
                  return (
                    <td key={i} className={`num ${cell}`} style={shade(share)}>
                      {fmtPercent(share)}
                      <span className="sr-only">, {tip}</span>
                      <HoverTip text={tip} placement="top" />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="flex min-h-12 items-center gap-2 border-t border-line px-4 py-2 text-small text-muted md:px-5">
        <StripeLogo size={16} />
        From Stripe{synced ? `, updated ${fmtAgo(synced)}` : ""}
      </p>
    </section>
  );
}
