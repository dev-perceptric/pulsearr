"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { dimsOf, filterKey, filtersFromQuery, withFilter, type Dim, type Filters } from "@/components/breakdownState";
import { HoverTip } from "@/components/Floating";
import { ArrowDown, ArrowUp } from "@/components/Icons";
import { hasTime, keyNumbers, pageCell, pageCols, sortFromQuery, sortPages, type PageCol } from "@/components/pagesState";
import { RangePicker } from "@/components/RangePicker";
import { setQuery, useRange, useSources } from "@/components/revenue";
import { Select } from "@/components/Select";
import { useSiteIntro } from "@/components/SiteIntro";
import { useSitePick } from "@/components/SitePicker";
import { dashboardState } from "@/components/sourceState";
import { LoadError } from "@/components/StripeGate";
import { CardHead, Empty, Loading, Page, pickerClass, Search, Strip, StripNumber, TABLE, Td, Th, useHeld, useLoad, WIDE } from "@/components/ui";
import { loadPages, useSites } from "@/components/visitors";
import { fmtNum } from "@/lib/format";
import { compareLabel, rangeFor, SHORT_PRESETS, type Range } from "@/lib/ranges";
import { FilterButton, FilterChips } from "../overview/Filters";
import { BusyHours } from "./BusyHours";
import { LinksCard } from "./LinksCard";
import { PageSheet } from "./PageSheet";

// Behavior (docs/analytics-plan.md, release 1): every page with who saw it, how long it was on screen, how many left
// there and the new MRR of those who saw it before paying. Page views are kept 90 days, so the ranges stop there.

const TOP = 15;
/** With more pages than this there's a search. */
const FEW = 30;

export function BehaviorScreen() {
  const { sb, workspace } = useShell();
  const src = useSources(sb, workspace.id);
  const sites = useSites(sb, workspace.id);
  const [asked, setRange, now] = useRange();
  const range = SHORT_PRESETS.some((p) => p.value === asked.preset) ? asked : rangeFor("30d", now);
  const [site, picker] = useSitePick(sites);
  const query = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => filtersFromQuery(query.toString()));
  const intro = useSiteIntro(sites, "chart", "See which pages sell");
  const pick = (by: Dim, value: string | null | undefined) => {
    setFilters((f) => withFilter(f, by, value));
    setQuery(by, value === undefined ? null : (value ?? ""));
  };
  const ready = !intro && src.data;
  return (
    <Page
      title="Behavior"
      actions={
        ready ? (
          <>
            {picker}
            <FilterButton range={range} site={site} filters={filters} dims={dimsOf(sites.data)} pick={pick} />
            <RangePicker range={range} now={now} options={SHORT_PRESETS} onChange={setRange} />
          </>
        ) : undefined
      }
      toolbar={ready && Object.keys(filters).length ? <FilterChips filters={filters} pick={pick} /> : undefined}
    >
      {intro ??
        (src.data ? (
          <div className={`${WIDE} space-y-6`}>
            <PagesCard key={workspace.id} range={range} site={site} filters={filters} currency={src.data.currency} stripe={dashboardState(src.data.sources) !== "none"} />
            <LinksCard range={range} site={site} filters={filters} currency={src.data.currency} stripe={dashboardState(src.data.sources) !== "none"} />
            <BusyHours range={range} site={site} filters={filters} />
          </div>
        ) : src.error ? (
          <LoadError message={src.error} onRetry={src.reload} />
        ) : (
          <Loading />
        ))}
    </Page>
  );
}

function PagesCard({ range, site, filters, currency, stripe }: { range: Range; site: string | null; filters: Filters; currency: string; stripe: boolean }) {
  const { sb, workspace } = useShell();
  const query = useSearchParams();
  const [sort, setSort] = useState(() => sortFromQuery(query.toString()));
  const [open, setOpen] = useState(() => query.get("page"));
  const [typed, setTyped] = useState("");
  const [all, setAll] = useState(false);
  const key = `pages:${workspace.id}:${range.from}:${range.to}:${site ?? ""}:${filterKey(filters)}`;
  const { data, error, reload } = useLoad(() => loadPages(sb, workspace.id, range, site, filters), key, key);
  const [held, stale] = useHeld(data, workspace.id);
  if (!held || (stale && error)) return error ? <LoadError message={error} onRetry={reload} /> : <Loading />;

  const cols = pageCols(hasTime(held), stripe);
  const by = cols.some((c) => c.id === sort.id) ? sort : { id: "visitors" as const, up: false };
  const wanted = typed.trim().toLowerCase();
  const rows = sortPages(wanted ? held.rows.filter((r) => r.path.toLowerCase().includes(wanted)) : held.rows, by.id, by.up);
  const shown = all ? rows : rows.slice(0, TOP);
  const sortBy = (id: PageCol, up: boolean) => {
    setSort({ id, up });
    setQuery("sort", id === "visitors" && !up ? null : `${id}${up ? ".up" : ""}`);
  };
  const show = (path: string | null) => {
    setOpen(path);
    setQuery("page", path);
  };
  return (
    <section className={`card ${stale ? "stale" : ""}`} aria-label="Pages" aria-busy={stale}>
      <Strip label="All pages">
        {keyNumbers(held).map((k) => (
          <StripNumber key={k.label} label={k.label} value={k.value} change={k.change} tone={k.tone} versus={`vs. ${compareLabel(range)}`} />
        ))}
      </Strip>
      <CardHead title="Pages">
        {held.rows.length > FEW ? <Search value={typed} onChange={setTyped} placeholder="Find a page" /> : null}
        <div className="md:hidden">
          <Select ariaLabel="Sort by" lead="Sort by" value={by.id} options={cols.map((c) => ({ value: c.id, label: c.label }))} onChange={(id) => sortBy(id, false)} className={pickerClass} />
        </div>
      </CardHead>
      {rows.length ? (
        <>
          <ul className="md:hidden" aria-label="Pages">
            {shown.map((r) => (
              <li key={r.path} className="border-b border-line last:border-b-0">
                <button type="button" onClick={() => show(r.path)} className="row-hover w-full space-y-1 px-4 py-3 text-left">
                  <span className="flex items-baseline gap-3">
                    <span className="min-w-0 flex-1 font-medium wrap-anywhere text-ink">{r.path}</span>
                    {stripe ? <span className="num font-semibold text-ink">{pageCell(r, "new_mrr", currency)}</span> : null}
                  </span>
                  <span className="num flex flex-wrap gap-x-4 gap-y-1 text-small text-muted">
                    {cols.filter((c) => c.id !== "new_mrr").map((c) => (
                      <span key={c.id}>
                        {c.label} <span className="text-ink">{pageCell(r, c.id, currency)}</span>
                      </span>
                    ))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <table className={`${TABLE} hidden md:table`}>
            <thead>
              <tr>
                <Th>Page</Th>
                {cols.map((c) => (
                  <Th key={c.id} aria-sort={by.id === c.id ? (by.up ? "ascending" : "descending") : undefined} className="w-28 text-right">
                    <button type="button" onClick={() => sortBy(c.id, by.id === c.id && !by.up)} className={`tap inline-flex items-center gap-1 rounded-xs text-right hover:text-ink ${by.id === c.id ? "text-ink" : ""}`}>
                      {by.id === c.id ? by.up ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : null}
                      {c.label}
                      {c.tip ? <HoverTip text={c.tip} wrap /> : null}
                    </button>
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.path} className="row-hover row-link">
                  <Td>
                    <button type="button" onClick={() => show(r.path)} className="cover block w-full rounded-xs text-left font-medium wrap-anywhere text-ink">
                      {r.path}
                    </button>
                  </Td>
                  {cols.map((c) => (
                    <Td key={c.id} className={`num text-right ${c.id === "new_mrr" ? "font-semibold text-ink" : ""}`}>
                      {pageCell(r, c.id, currency)}
                    </Td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > shown.length || held.total > held.rows.length ? (
            <div className="num flex min-h-12 flex-wrap items-center gap-x-4 border-t border-line px-4 md:px-5">
              {rows.length > shown.length ? (
                <button type="button" className="tap min-h-12 rounded-xs font-medium text-brand hover:underline" onClick={() => setAll(true)}>
                  Show all {fmtNum(rows.length)}
                </button>
              ) : null}
              {held.total > held.rows.length ? <span className="text-muted">The top {fmtNum(held.rows.length)} of {fmtNum(held.total)} pages</span> : null}
            </div>
          ) : null}
        </>
      ) : (
        <Empty compact scene={wanted || Object.keys(filters).length ? "search" : "quiet"} title={wanted ? "No page matches" : Object.keys(filters).length ? "Nobody matches" : "No visitors in this range"} />
      )}
      {open ? <PageSheet path={open} range={range} site={site} filters={filters} currency={currency} stripe={stripe} onOpen={show} onClose={() => show(null)} /> : null}
    </section>
  );
}
