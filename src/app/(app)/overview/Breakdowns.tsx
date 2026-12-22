"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { barOf, DIMS, filterKey, type BreakdownRow, type Dim, type Filters } from "@/components/breakdownState";
import { Modal } from "@/components/Overlay";
import { wholeMoney } from "@/components/overviewState";
import { Avatar, Button, ErrorNote, Segmented, useLoad } from "@/components/ui";
import { loadBreakdown } from "@/components/visitors";
import { fmtNum } from "@/lib/format";
import type { Range } from "@/lib/ranges";
import { WorldMap } from "./WorldMap";

// Where visitors came from, where they are, what they saw first and what they use, with the new MRR each row brought,
// most money first. Pressing a row counts only visitors like it across the whole Overview; pressing it again stops.

type Pick = (by: Dim, value: string | null | undefined) => void;
type Props = { range: Range; site: string | null; filters: Filters; pick: Pick; currency: string; stripe: boolean };

/** Two columns, so a tall card leaves no gap beside it. */
const COLUMNS: { title: string; dims: Dim[] }[][] = [
  [
    { title: "Sources", dims: ["source", "channel", "campaign"] },
    { title: "First pages", dims: ["landing"] },
  ],
  [
    { title: "Countries", dims: ["country"] },
    { title: "Devices", dims: ["device", "browser", "os"] },
  ],
];
const SHORT = 6;

export const Breakdowns = (props: Props) => (
  <div className="grid items-start gap-5 lg:grid-cols-2">
    {COLUMNS.map((cards, i) => (
      <div key={i} className="grid min-w-0 gap-5">
        {cards.map((c) => (
          <Card key={c.title} {...c} {...props} />
        ))}
      </div>
    ))}
  </div>
);

function Card({ title, dims, range, site, filters, pick, currency, stripe }: { title: string; dims: Dim[] } & Props) {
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
    <section className="card min-w-0 px-5 py-5 md:px-6" aria-label={title}>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-[20px] leading-7 font-black">{title}</h2>
        {dims.length > 1 ? <Segmented label={title} value={by} options={dims.map((d) => ({ value: d, label: DIMS[d] }))} onChange={setBy} /> : null}
      </div>
      {by === "country" ? <WorldMap rows={rows ?? []} /> : null}
      {!rows ? (
        error ? (
          <div className="mt-3 space-y-3">
            <ErrorNote message={error} />
            <Button variant="secondary" onClick={reload}>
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
        <p className="mt-3 text-[15px] text-muted">No visitors in this range</p>
      )}
      {rows && rows.length > SHORT ? (
        <Button variant="secondary" small className="mt-3" onClick={() => setAll(true)}>
          Show all {fmtNum(rows.length)}
        </Button>
      ) : null}
      {by === "country" ? (
        // DB-IP's free file asks for this link wherever its results show.
        <p className="mt-3 text-[13px] leading-[18px] text-muted">
          <a href="https://db-ip.com" target="_blank" rel="noreferrer" className="rounded-xs underline hover:text-ink">
            IP geolocation by DB-IP
          </a>
        </p>
      ) : null}
      {all && rows ? (
        <Modal wide title={dims.length > 1 ? DIMS[by] : title} onClose={() => setAll(false)}>
          {list(rows, () => setAll(false))}
        </Modal>
      ) : null}
    </section>
  );
}

function Rows({ by, rows, of, picked, currency, onPick }: { by: Dim; rows: BreakdownRow[]; of: BreakdownRow[]; picked: Filters; currency: string | null; onPick: (r: BreakdownRow) => void }) {
  return (
    <div className="mt-3">
      <p className="flex items-center gap-3 px-2 pb-1 text-[13px] leading-[18px] font-medium text-muted" aria-hidden="true">
        <span className="flex-1">{DIMS[by]}</span>
        <span className="w-16 text-right">Visitors</span>
        {currency ? <span className="w-20 text-right">New MRR</span> : null}
      </p>
      <ul className="space-y-1">
        {rows.map((r) => {
          const inside = (
            <>
              <span className="absolute inset-y-0 left-0 rounded-xs bg-brand-soft" style={{ width: `${barOf(r, of) * 100}%` }} aria-hidden="true" />
              <span className="relative">{by === "country" ? <CountryTile code={r.value} /> : <Avatar square label={r.known ? r.label : "?"} size={28} />}</span>
              <span className={`relative min-w-0 flex-1 text-[15px] leading-5 font-semibold wrap-anywhere ${r.value == null ? "text-muted" : "text-ink"}`}>{r.label}</span>
              <span className="num relative w-16 text-right text-[14px] text-ink">
                <span className="sr-only">Visitors: </span>
                {fmtNum(r.visitors)}
              </span>
              {currency ? (
                <span className="num relative w-20 text-right text-[15px] font-black text-ink">
                  <span className="sr-only">New MRR: </span>
                  {wholeMoney(r.new_mrr, currency)}
                </span>
              ) : null}
            </>
          );
          const look = "relative flex min-h-11 w-full items-center gap-3 rounded-xs px-2 py-1.5 text-left";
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
    </div>
  );
}

const CountryTile = ({ code }: { code: string | null }) => (
  <span className={`tile-square inline-flex h-7 w-9 items-center justify-center text-[13px] leading-none font-black text-ink ${code ? "bg-sky" : "bg-silver"}`} aria-hidden="true">
    {code ?? "?"}
  </span>
);
