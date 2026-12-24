"use client";

import { useRef, useState } from "react";
import { useShell } from "@/components/AppShell";
import { DIMS, filterKey, filterText, type BreakdownRow, type Dim, type Filters } from "@/components/breakdownState";
import { Floating } from "@/components/Floating";
import { ChevronLeft, ChevronRight, Filter, Refresh, X } from "@/components/Icons";
import { DimIcon, PICTURED } from "@/components/Marks";
import { Button, buttonClass, CONTROL, ErrorNote, Search, useLoad } from "@/components/ui";
import { loadBreakdown } from "@/components/visitors";
import { fmtNum } from "@/lib/format";
import type { Range } from "@/lib/ranges";

// Counting only some visitors, on both of the Overview's tabs: a menu of everything they can be picked by, and what's
// picked as buttons that stop it.

/** A value picks it (null: the visitors without one), undefined stops picking by it. */
export type Pick = (by: Dim, value: string | null | undefined) => void;

export function FilterChips({ filters, pick }: { filters: Filters; pick: Pick }) {
  return (Object.entries(filters) as [Dim, string | null][]).map(([by, value]) => (
    <button key={by} type="button" onClick={() => pick(by, undefined)} className={`${buttonClass("soft")} max-w-full wrap-anywhere`} aria-label={`Stop filtering by ${filterText(by, value)}`}>
      <DimIcon by={by} value={value} size={16} />
      {filterText(by, value)}
      <X size={16} className="shrink-0" />
    </button>
  ));
}

const ITEM = `flex w-full items-center gap-2 rounded-xs px-2 py-1 text-left hover:bg-hover ${CONTROL}`;

export function FilterButton({ range, site, filters, pick }: { range: Range; site: string | null; filters: Filters; pick: Pick }) {
  const box = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [by, setBy] = useState<Dim | null>(null);
  const left = (Object.keys(DIMS) as Dim[]).filter((d) => !(d in filters));
  const close = () => setOpen(false);
  if (!left.length) return null;
  return (
    <>
      <button
        ref={box}
        type="button"
        className={buttonClass("secondary")}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setBy(null);
          setOpen((o) => !o);
        }}
      >
        <Filter size={16} />
        Filter
      </button>
      {open ? (
        <Floating anchor={box} placement="bottom-end" onClose={close} role="dialog" aria-label="Filter" className="w-72 max-w-[calc(100vw-16px)] rounded-md border border-line bg-panel p-1 shadow-pop">
          {by ? (
            <>
              <button type="button" className={`${ITEM} font-medium`} onClick={() => setBy(null)}>
                <ChevronLeft size={16} className="text-muted" />
                {DIMS[by]}
              </button>
              <Values
                by={by}
                range={range}
                site={site}
                filters={filters}
                onPick={(v) => {
                  close();
                  pick(by, v);
                }}
              />
            </>
          ) : (
            left.map((d) => (
              <button key={d} type="button" className={ITEM} onClick={() => setBy(d)}>
                <span className="flex-1">{DIMS[d]}</span>
                <ChevronRight size={16} className="text-muted" />
              </button>
            ))
          )}
        </Floating>
      ) : null}
    </>
  );
}

/** With more than this many, there's a search. */
const FEW = 8;

function Values({ by, range, site, filters, onPick }: { by: Dim; range: Range; site: string | null; filters: Filters; onPick: (value: string | null) => void }) {
  const { sb, workspace } = useShell();
  const [typed, setTyped] = useState("");
  // The same read, kept under the same name, as the Overview's cards.
  const key = `breakdown:${workspace.id}:${by}:${range.from}:${range.to}:${site ?? ""}:${filterKey(filters)}`;
  const { data, error, reload } = useLoad<BreakdownRow[]>(() => loadBreakdown(sb, workspace.id, by, range, site, filters), key, key);
  if (!data)
    return error ? (
      <div className="space-y-3 p-2">
        <ErrorNote message={error} />
        <Button variant="secondary" onClick={reload}>
          <Refresh size={16} />
          Retry
        </Button>
      </div>
    ) : (
      <div className="space-y-1 p-2" role="status" aria-label="Loading">
        {[0, 1, 2].map((i) => (
          <span key={i} className="bone block h-8 w-full" />
        ))}
      </div>
    );
  const all = data.filter((r) => r.known).sort((a, b) => (b.visitors ?? 0) - (a.visitors ?? 0));
  const rows = all.filter((r) => r.label.toLowerCase().includes(typed.trim().toLowerCase()));
  return (
    <>
      {all.length > FEW ? (
        <div className="p-1">
          <Search value={typed} onChange={setTyped} placeholder={`Search ${all.length} values`} />
        </div>
      ) : null}
      <div className="max-h-72 overflow-y-auto">
        {rows.map((r) => (
          <button key={r.value ?? ""} type="button" className={ITEM} onClick={() => onPick(r.value)}>
            {PICTURED.includes(by) ? <DimIcon by={by} value={r.value} size={16} /> : null}
            <span className={`min-w-0 flex-1 wrap-anywhere ${r.value == null ? "text-muted" : ""}`}>{r.label}</span>
            <span className="num text-muted">
              {fmtNum(r.visitors)}
              <span className="sr-only"> visitors</span>
            </span>
          </button>
        ))}
        {rows.length ? null : <p className="p-2 text-muted">{all.length ? "Nothing matches" : "No visitors in this range"}</p>}
      </div>
    </>
  );
}
