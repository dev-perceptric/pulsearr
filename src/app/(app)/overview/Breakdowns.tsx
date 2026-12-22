"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { barOf, filterKey, type BreakdownRow, type Dim, type Filters } from "@/components/breakdownState";
import { Refresh } from "@/components/Icons";
import { DimIcon } from "@/components/Marks";
import { Modal } from "@/components/Overlay";
import { wholeMoney } from "@/components/overviewState";
import { Button, ErrorNote, useLoad } from "@/components/ui";
import { loadBreakdown } from "@/components/visitors";
import { fmtNum } from "@/lib/format";
import type { Range } from "@/lib/ranges";
import { WorldMap } from "./WorldMap";

// Where visitors came from, where they are, what they saw first and what they use, with the new MRR each row brought,
// most money first. Pressing a row counts only visitors like it across the whole Overview; pressing it again stops.

type Pick = (by: Dim, value: string | null | undefined) => void;
type Props = { range: Range; site: string | null; filters: Filters; pick: Pick; currency: string; stripe: boolean };

/** Two columns that end where they end, a line between them. The first name in each block is its title. */
const COLUMNS: Dim[][][] = [
  [["source", "channel", "campaign"], ["landing"]],
  [["country"], ["device", "browser", "os"]],
];
const NAMES: Record<Dim, string> = { source: "Sources", channel: "Channels", campaign: "Campaigns", landing: "First pages", country: "Countries", device: "Devices", browser: "Browsers", os: "Systems" };
const SHORT = 6;

export const Breakdowns = (props: Props) => (
  <div className="grid border-t border-line lg:grid-cols-2">
    {COLUMNS.map((blocks, i) => (
      <div key={i} className={`min-w-0 divide-y divide-line ${i ? "max-lg:border-t max-lg:border-line lg:border-l lg:border-line lg:pl-8" : "lg:pr-8"}`}>
        {blocks.map((dims) => (
          <Block key={dims[0]} dims={dims} {...props} />
        ))}
      </div>
    ))}
  </div>
);

function Block({ dims, range, site, filters, pick, currency, stripe }: { dims: Dim[] } & Props) {
  const { sb, workspace } = useShell();
  const [by, setBy] = useState<Dim>(dims[0]!);
  const [all, setAll] = useState(false);
  const key = `breakdown:${workspace.id}:${by}:${range.from}:${range.to}:${site ?? ""}:${filterKey(filters)}`;
  const { data: rows, error, reload } = useLoad(() => loadBreakdown(sb, workspace.id, by, range, site, filters), key, key);
  const list = (shown: BreakdownRow[], after?: () => void) => (
    <Rows
      by={by}
      rows={shown}
      of={rows ?? []}
      picked={filters}
      currency={stripe ? currency : null}
      onPick={(r) => {
        pick(by, by in filters ? undefined : r.value);
        after?.();
      }}
    />
  );
  return (
    <section className="min-w-0 py-6" aria-label={NAMES[dims[0]!]}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2.5 text-[15px] leading-6">
        <h2 className={`flex min-w-0 flex-1 flex-wrap gap-x-4 tracking-normal ${dims.length > 1 ? "max-sm:basis-full" : ""}`}>
          {dims.length > 1
            ? dims.map((d) => (
                <button key={d} type="button" aria-pressed={by === d} onClick={() => setBy(d)} className={`rounded-xs py-1 ${by === d ? "text-ink" : "font-medium text-muted hover:text-ink"}`}>
                  {NAMES[d]}
                </button>
              ))
            : <span className="py-1">{NAMES[by]}</span>}
        </h2>
        <Columns money={stripe} />
      </div>
      {by === "country" ? <WorldMap rows={rows ?? []} /> : null}
      {!rows ? (
        error ? (
          <div className="mt-3 space-y-3">
            <ErrorNote message={error} />
            <Button variant="secondary" onClick={reload}>
              <Refresh size={16} />
              Retry
            </Button>
          </div>
        ) : (
          <div className="mt-4 space-y-3" role="status" aria-label="Loading">
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="bone block h-9 w-full" />
            ))}
          </div>
        )
      ) : rows.length ? (
        list(rows.slice(0, SHORT))
      ) : (
        <p className="mt-3 px-2.5 text-[15px] text-muted">No visitors in this range</p>
      )}
      {rows && rows.length > SHORT ? (
        <button type="button" className="mt-3 rounded-xs px-2.5 text-[15px] leading-6 font-medium text-brand hover:underline" onClick={() => setAll(true)}>
          Show all {fmtNum(rows.length)}
        </button>
      ) : null}
      {by === "country" ? (
        // DB-IP's free file asks for this link wherever its results show.
        <p className="mt-3 px-2.5 text-[13px] leading-[18px] text-muted">
          <a href="https://db-ip.com" target="_blank" rel="noreferrer" className="rounded-xs underline hover:text-ink">
            IP geolocation by DB-IP
          </a>
        </p>
      ) : null}
      {all && rows ? (
        <Modal wide title={NAMES[by]} onClose={() => setAll(false)}>
          <div className="flex px-2.5">
            <Columns money={stripe} />
          </div>
          {list(rows, () => setAll(false))}
        </Modal>
      ) : null}
    </section>
  );
}

/** The names over the two number columns. Screen readers get them on every number instead. */
const Columns = ({ money }: { money: boolean }) => (
  <p className="ml-auto flex gap-2 text-[14px] leading-6 text-muted" aria-hidden="true">
    <span className="w-16 text-right">Visitors</span>
    {money ? <span className="w-20 text-right">New MRR</span> : null}
  </p>
);

function Rows({ by, rows, of, picked, currency, onPick }: { by: Dim; rows: BreakdownRow[]; of: BreakdownRow[]; picked: Filters; currency: string | null; onPick: (r: BreakdownRow) => void }) {
  return (
    <ul className="mt-2 space-y-1">
      {rows.map((r) => {
        const inside = (
          <>
            <span className="absolute inset-y-0 left-0 rounded-xs bg-brand-soft" style={{ width: `${barOf(r, of) * 100}%` }} aria-hidden="true" />
            <span className="relative flex w-[18px] justify-center">
              <DimIcon by={by} value={r.value} known={r.known} />
            </span>
            <span className={`relative min-w-0 flex-1 wrap-anywhere ${r.value == null ? "text-muted" : "text-ink"}`}>{r.label}</span>
            <span className="num relative w-16 text-right text-muted">
              <span className="sr-only">Visitors: </span>
              {fmtNum(r.visitors)}
            </span>
            {currency ? (
              <span className="num relative -ml-1 w-20 text-right font-semibold text-ink">
                <span className="sr-only">New MRR: </span>
                {wholeMoney(r.new_mrr, currency)}
              </span>
            ) : null}
          </>
        );
        const look = "relative flex min-h-9 w-full items-center gap-3 rounded-xs px-2.5 py-1.5 text-left text-[15px] leading-6 max-md:min-h-11";
        return (
          <li key={`${r.known}:${r.value ?? ""}`}>
            {r.known ? (
              <button type="button" aria-pressed={by in picked} onClick={() => onPick(r)} className={`${look} row-hover`}>
                {inside}
              </button>
            ) : (
              <div className={look}>{inside}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
