"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { barOf, filterKey, type BreakdownRow, type Dim, type Filters } from "@/components/breakdownState";
import { Refresh } from "@/components/Icons";
import { DimIcon, PICTURED } from "@/components/Marks";
import { Modal } from "@/components/Overlay";
import { wholeMoney } from "@/components/overviewState";
import { Button, CONTROL, ErrorNote, useHeld, useLoad } from "@/components/ui";
import { loadBreakdown } from "@/components/visitors";
import { fmtNum } from "@/lib/format";
import type { Range } from "@/lib/ranges";
import { WorldMap } from "./WorldMap";

// Where visitors came from, where they are, what they saw first and what they use, with the new MRR each row brought,
// most money first. Pressing a row counts only visitors like it across the whole Overview; pressing it again stops.

type Pick = (by: Dim, value: string | null | undefined) => void;
type Props = { range: Range; site: string | null; filters: Filters; pick: Pick; currency: string; stripe: boolean; dims: Dim[] };

const NAMES: Record<Dim, string> = { source: "Sources", channel: "Channels", campaign: "Campaigns", landing: "First pages", country: "Countries", device: "Devices", browser: "Browsers", os: "Systems", language: "Languages" };
const SHORT = 6;

/** Cards in rows of equal height: the two longest lists side by side, countries beside their map, then the short ones. */
export const Breakdowns = (props: Props) => (
  <div className="space-y-6">
    <div className="grid gap-6 lg:grid-cols-2">
      <Block {...props} dims={["source", "channel", "campaign"]} />
      <Block {...props} dims={["landing"]} />
    </div>
    <Block {...props} dims={["country"]} />
    <div className="grid gap-6 xl:grid-cols-3">
      <Block {...props} dims={["device"]} />
      <Block {...props} dims={["browser"]} />
      <Block {...props} dims={props.dims.includes("language") ? ["os", "language"] : ["os"]} />
    </div>
  </div>
);

function Block({ dims, range, site, filters, pick, currency, stripe }: Props) {
  const { sb, workspace } = useShell();
  const [by, setBy] = useState<Dim>(dims[0]!);
  const [all, setAll] = useState(false);
  const key = `breakdown:${workspace.id}:${by}:${range.from}:${range.to}:${site ?? ""}:${filterKey(filters)}`;
  const { data, error, reload } = useLoad(() => loadBreakdown(sb, workspace.id, by, range, site, filters), key, key);
  const [held, stale] = useHeld(data, `${workspace.id}:${by}`);
  const rows = stale && error ? null : held;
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
  const body = (
    <div className={`flex min-w-0 flex-1 flex-col p-1 pb-2 md:p-2 ${stale ? "stale" : ""}`} aria-busy={stale}>
      {!rows ? (
        error ? (
          <div className="space-y-3 p-3">
            <ErrorNote message={error} />
            <Button variant="secondary" onClick={reload}>
              <Refresh size={16} />
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-1 px-3 pt-8" role="status" aria-label="Loading">
            {Array.from({ length: SHORT }, (_, i) => (
              <span key={i} className="bone block h-9 w-full" />
            ))}
          </div>
        )
      ) : rows.length ? (
        list(rows.slice(0, SHORT))
      ) : (
        <p className="p-3 text-muted">No visitors in this range</p>
      )}
      {rows && rows.length > SHORT ? (
        <button type="button" className="mt-auto self-start rounded-xs px-3 pt-3 pb-1 font-medium max-md:pb-3 text-brand hover:underline" onClick={() => setAll(true)}>
          Show all {fmtNum(rows.length)}
        </button>
      ) : null}
    </div>
  );
  return (
    <section className="card flex min-w-0 flex-col" aria-label={NAMES[dims[0]!]}>
      <h2 className="flex flex-wrap gap-x-5 border-b border-line px-4 text-body md:px-5">
        {dims.length > 1
          ? dims.map((d) => (
              <button key={d} type="button" aria-pressed={by === d} onClick={() => setBy(d)} className="pick min-h-12 font-semibold">
                {NAMES[d]}
              </button>
            ))
          : <span className="flex min-h-12 items-center">{NAMES[by]}</span>}
      </h2>
      {by === "country" ? (
        <div className="grid lg:grid-cols-2">
          <div className="flex min-w-0 flex-col justify-between gap-4 border-line px-4 py-4 max-lg:border-b md:px-5 lg:border-r">
            <WorldMap rows={rows ?? []} />
            {/* DB-IP's free file asks for this link wherever its results show. */}
            <p className="text-small text-muted">
              <a href="https://db-ip.com" target="_blank" rel="noreferrer" className="tap rounded-xs underline hover:text-ink">
                IP geolocation by DB-IP
              </a>
            </p>
          </div>
          {body}
        </div>
      ) : (
        body
      )}
      {all && rows ? (
        <Modal wide title={NAMES[by]} onClose={() => setAll(false)}>
          <div className="-mx-3">{list(rows, () => setAll(false))}</div>
        </Modal>
      ) : null}
    </section>
  );
}

function Rows({ by, rows, of, picked, currency, onPick }: { by: Dim; rows: BreakdownRow[]; of: BreakdownRow[]; picked: Filters; currency: string | null; onPick: (r: BreakdownRow) => void }) {
  const pictured = PICTURED.includes(by);
  return (
    <>
    {/* The names over the two number columns. Screen readers get them on every number instead. */}
    <p className="flex h-8 items-center justify-end gap-2 px-3 text-small font-medium text-muted" aria-hidden="true">
      <span className="w-16 text-right">Visitors</span>
      {currency ? <span className="w-20 text-right">New MRR</span> : null}
    </p>
    <ul className="space-y-1">
      {rows.map((r) => {
        const inside = (
          <>
            <span className="absolute inset-y-0 left-0 rounded-xs bg-brand-soft" style={{ width: `${barOf(r, of) * 100}%` }} aria-hidden="true" />
            {pictured ? (
              <span className="relative flex w-5 justify-center">
                <DimIcon by={by} value={r.value} known={r.known} />
              </span>
            ) : null}
            <span className={`relative min-w-0 flex-1 wrap-anywhere ${r.value == null ? "text-muted" : "text-ink"}`}>{r.label}</span>
            <span className="num relative ml-1 w-16 text-right text-muted">
              <span className="sr-only">Visitors: </span>
              {fmtNum(r.visitors)}
            </span>
            {currency ? (
              <span className="num relative w-20 text-right font-semibold text-ink">
                <span className="sr-only">New MRR: </span>
                {wholeMoney(r.new_mrr, currency)}
              </span>
            ) : null}
          </>
        );
        const look = `relative flex w-full items-center gap-2 rounded-xs px-3 py-1 text-left ${CONTROL}`;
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
    </>
  );
}
