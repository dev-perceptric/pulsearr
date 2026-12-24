"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { DIMS, dimsOf, filterKey, filtersFromQuery, withFilter, type Dim, type Filters } from "@/components/breakdownState";
import { cellText, changeOf, colsFor, openView, rowsShown, sortRows, standout, tableText, viewFromQuery, type ColId, type Row, type View } from "@/components/exploreState";
import { ArrowDown, ArrowUp, ChevronRight, Filter, Refresh } from "@/components/Icons";
import { DimIcon, PICTURED } from "@/components/Marks";
import { Otto } from "@/components/Otto";
import { RangePicker } from "@/components/RangePicker";
import { useRange, useSources } from "@/components/revenue";
import { Select } from "@/components/Select";
import { useSiteIntro } from "@/components/SiteIntro";
import { useSitePick } from "@/components/SitePicker";
import { dashboardState } from "@/components/sourceState";
import { LoadError } from "@/components/StripeGate";
import { Button, CopyButton, Empty, ErrorNote, IconButton, Loading, Page, pickerClass, Switch, TABLE, Td, Th, useHeld, useLoad, WIDE } from "@/components/ui";
import { loadExplore, useSites } from "@/components/visitors";
import { fmtNum } from "@/lib/format";
import type { Range } from "@/lib/ranges";
import { FilterButton, FilterChips } from "../Filters";
import { OverviewTabs } from "../OverviewTabs";
import { Buyers } from "./Buyers";
import { Views } from "./Views";

// Explore (docs/analytics-plan.md, release 1): visitors split by anything, each row split again by another, down to the
// customers behind a number. The rows add up to the Overview's numbers. Everything picked stays in the address.

const TOP = 10;
const TOP_PARTS = 5;

/** What's picked, from the address as it was opened, and a way to change it in both places. */
function useAddress(): [string, (next: string) => void] {
  const query = useSearchParams();
  const [search, setSearch] = useState(() => query.toString());
  return [
    search,
    (next) => {
      setSearch(next);
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${next ? `?${next}` : ""}`);
    },
  ];
}

export function ExploreScreen() {
  const { sb, workspace } = useShell();
  const src = useSources(sb, workspace.id);
  const sites = useSites(sb, workspace.id);
  const [range, setRange, now] = useRange();
  const [site, picker] = useSitePick(sites);
  const [search, setSearch] = useAddress();
  const intro = useSiteIntro(sites, "chart", "See which visitors pay");
  const filters = filtersFromQuery(search);
  const view = viewFromQuery(search, filters);
  // The days and the website are changed by their own pickers, so the address itself is what's changed here.
  const change = (values: Record<string, string | null>) => {
    const q = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(values)) {
      if (v === null) q.delete(k);
      else q.set(k, v);
    }
    setSearch(q.toString());
  };
  const pick = (by: Dim, value: string | null | undefined) => change({ [by]: value === undefined ? null : (value ?? "") });
  const ready = !intro && src.data;
  return (
    <Page
      title="Overview"
      tabs={intro ? undefined : <OverviewTabs value="explore" />}
      actions={
        ready ? (
          <>
            {picker}
            <FilterButton range={range} site={site} filters={filters} dims={dimsOf(sites.data)} pick={pick} />
            <Views onOpen={(v) => setSearch(openView(window.location.search, v))} />
            <RangePicker range={range} now={now} onChange={setRange} />
          </>
        ) : undefined
      }
      toolbar={ready && Object.keys(filters).length ? <FilterChips filters={filters} pick={pick} /> : undefined}
    >
      {intro ??
        (src.data ? (
          <Table
            key={workspace.id}
            range={range}
            site={site}
            filters={filters}
            every={dimsOf(sites.data)}
            view={view}
            change={change}
            currency={src.data.currency}
            stripe={dashboardState(src.data.sources) !== "none"}
          />
        ) : src.error ? (
          <LoadError message={src.error} onRetry={src.reload} />
        ) : (
          <Loading />
        ))}
    </Page>
  );
}

type Change = (values: Record<string, string | null>) => void;
type Shared = { range: Range; site: string | null; filters: Filters; view: View; currency: string; stripe: boolean; change: Change; onBuyers: (f: Filters) => void };

const same = (a: string | null) => (a === null ? "none" : `=${a}`);
const only = (values: Filters) => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v ?? ""]));

function Table({ range, site, filters, every, view, change, currency, stripe }: Omit<Shared, "onBuyers"> & { every: Dim[] }) {
  const { sb, workspace } = useShell();
  const [buyers, setBuyers] = useState<Filters | null>(null);
  const [all, setAll] = useState("");
  const [opened, setOpened] = useState<{ of: string; values: string[] }>({ of: "", values: [] });
  const of = `${view.by}:${site ?? ""}:${filterKey(filters)}`;
  const key = `explore:${workspace.id}:${range.from}:${range.to}:${of}`;
  const { data, error, reload } = useLoad(() => loadExplore(sb, workspace.id, view.by, range, site, filters), key, key);
  const [held, stale] = useHeld(data, `${workspace.id}:${view.by}`);
  if (!held || (stale && error)) return error ? <LoadError message={error} onRetry={reload} /> : <Loading />;

  const cols = colsFor(stripe);
  const sort: ColId = cols.some((c) => c.id === view.sort) ? view.sort : "visitors";
  const rows = sortRows(rowsShown(held.rows, view.compare), sort, view.up);
  const { total } = held;
  const shown = all === of ? rows : rows.slice(0, TOP);
  const open = opened.of === of ? opened.values : [];
  const toggle = (r: Row) => {
    const k = same(r.value);
    setOpened({ of, values: open.includes(k) ? open.filter((x) => x !== k) : [...open, k] });
  };
  const by = (id: ColId, up: boolean) => change({ sort: id === "new_mrr" && !up ? null : `${id}${up ? ".up" : ""}` });
  const shared: Shared = { range, site, filters, view: { ...view, sort }, currency, stripe, change, onBuyers: setBuyers };
  const says = stripe ? standout(held.rows, total, currency) : null;
  const dims = (not: Dim) => (Object.keys(DIMS) as Dim[]).filter((d) => d === not || (every.includes(d) && !(d in filters))).map((d) => ({ value: d, label: DIMS[d] }));

  return (
    <div className={`${WIDE} space-y-6`} aria-busy={stale}>
      {says ? (
        <section className="flex items-start gap-3 md:items-center" aria-label="What Otto noticed">
          <Otto mood="calm" size={40} />
          <p className="num min-w-0 flex-1 text-lead wrap-anywhere text-ink">{says}</p>
        </section>
      ) : null}
      <section className={`card ${stale ? "stale" : ""}`} aria-label="Explore">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2 md:px-5">
          {/* Picking what the other one shows swaps them. */}
          <Select ariaLabel="Split by" lead="By" value={view.by} options={dims(view.by)} onChange={(d) => change({ by: d, then: d === view.then ? view.by : view.then })} className={pickerClass} />
          <Select ariaLabel="Then by" lead="Then" value={view.then} options={dims(view.then)} onChange={(d) => change({ then: d, by: d === view.by ? view.then : view.by })} className={pickerClass} />
          <div className="xl:hidden">
            <Select ariaLabel="Sort by" lead="Sort by" value={sort} options={cols.map((c) => ({ value: c.id, label: c.label }))} onChange={(id) => by(id, false)} className={pickerClass} />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <label className="flex min-h-9 items-center gap-2">
              <Switch on={view.compare} label="Compare to previous period" onChange={(v) => change({ compare: v ? "1" : null })} />
              Compare
            </label>
            <CopyButton label="Copy table" text={tableText(view.by, rows, total, currency, stripe)} />
          </div>
        </div>
        {rows.length ? (
          <>
            <ul className="xl:hidden" aria-label={DIMS[view.by]}>
              {shown.map((r) => (
                <Stacked key={same(r.value) + r.known} r={r} open={open.includes(same(r.value))} onToggle={() => toggle(r)} {...shared} />
              ))}
              <li className="px-4 py-3 md:px-5">
                <span className="flex items-baseline gap-3 font-semibold">
                  <span className="flex-1">Total</span>
                  {stripe ? <span className="num">{cellText(total.now, "new_mrr", currency)}</span> : null}
                </span>
                <Facts r={total} {...shared} />
              </li>
            </ul>
            <table className={`${TABLE} hidden xl:table`}>
              <thead>
                <tr>
                  <Th>{DIMS[view.by]}</Th>
                  {cols.map((c) => (
                    <Th key={c.id} aria-sort={sort === c.id ? (view.up ? "ascending" : "descending") : undefined} className={`${WIDTH[c.id]} text-right`}>
                      <button type="button" onClick={() => by(c.id, sort === c.id && !view.up)} className={`tap inline-flex items-center gap-1 rounded-xs text-right hover:text-ink ${sort === c.id ? "text-ink" : ""}`}>
                        {sort === c.id ? view.up ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : null}
                        {c.label}
                      </button>
                    </Th>
                  ))}
                  <Th className="w-14">
                    <span className="sr-only">Show only this row</span>
                  </Th>
                </tr>
              </thead>
              {shown.map((r) => {
                const isOpen = open.includes(same(r.value));
                return (
                  <tbody key={same(r.value) + r.known}>
                    <tr className="row-hover">
                      <Td>
                        <Name r={r} by={view.by} open={r.known ? isOpen : null} onToggle={() => toggle(r)} />
                      </Td>
                      <Cells r={r} {...shared} filters={r.known ? { ...filters, [view.by]: r.value } : null} />
                      <OnlyCell r={r} values={{ [view.by]: r.value }} change={change} />
                    </tr>
                    {isOpen && r.known ? <Parts of={r} wide {...shared} /> : null}
                  </tbody>
                );
              })}
              <tfoot>
                <tr className="font-semibold">
                  <Td className="border-b-0">Total</Td>
                  <Cells r={total} last {...shared} />
                  <Td className="border-b-0">{null}</Td>
                </tr>
              </tfoot>
            </table>
            {rows.length > shown.length ? <More n={rows.length} onClick={() => setAll(of)} className="border-t border-line px-4 md:px-5" /> : null}
          </>
        ) : (
          <Empty compact scene={Object.keys(filters).length ? "search" : "quiet"} title={Object.keys(filters).length ? "Nobody matches" : "No visitors in this range"} />
        )}
      </section>
      {buyers ? <Buyers range={range} site={site} filters={buyers} currency={currency} onClose={() => setBuyers(null)} /> : null}
    </div>
  );
}

const WIDTH: Record<ColId, string> = { visitors: "w-24", people: "w-24", customers: "w-28", rate: "w-28", new_mrr: "w-28", per_visitor: "w-36" };

const More = ({ n, onClick, className }: { n: number; onClick: () => void; className: string }) => (
  <div className={className}>
    <button type="button" className="tap min-h-12 rounded-xs font-medium text-brand hover:underline" onClick={onClick}>
      Show all {fmtNum(n)}
    </button>
  </div>
);

/** A row's name. One that can be split again opens with a press. */
function Name({ r, by, open, onToggle }: { r: Row; by: Dim; open: boolean | null; onToggle?: () => void }) {
  const inside = (
    <>
      {open === null ? null : <ChevronRight size={16} className={`text-muted transition-transform duration-[var(--dur-hover)] ${open ? "rotate-90" : ""}`} />}
      {PICTURED.includes(by) ? <DimIcon by={by} value={r.value} known={r.known} /> : null}
      <span className={`min-w-0 wrap-anywhere ${r.value === null ? "text-muted" : "text-ink"}`}>{r.label}</span>
    </>
  );
  return open === null ? (
    <span className="flex items-center gap-2 pl-6">{inside}</span>
  ) : (
    <button type="button" aria-expanded={open} onClick={onToggle} className={`flex w-full items-center gap-2 rounded-xs text-left min-h-9`}>
      {inside}
    </button>
  );
}

const Change = ({ r, id, currency }: { r: Row; id: ColId; currency: string }) => {
  const { text, tone } = changeOf(r, id, currency);
  return <span className={`text-small font-normal ${tone === "green" ? "text-success" : tone === "red" ? "text-danger" : "text-muted"}`}>{text}</span>;
};

/** A number, or for customers the way to who they are. */
function Value({ r, id, filters, currency, onBuyers }: { r: Row; id: ColId; filters: Filters | null; currency: string; onBuyers: (f: Filters) => void }) {
  const text = cellText(r.now, id, currency);
  if (id !== "customers" || !r.now.customers || !filters) return text;
  return (
    <button type="button" onClick={() => onBuyers(filters)} className="tap rounded-xs text-brand hover:underline" aria-label={`See ${text} new customers from ${r.label}`}>
      {text}
    </button>
  );
}

function Cells({ r, filters, last = false, view, currency, stripe, onBuyers }: { r: Row; filters: Filters | null; last?: boolean } & Omit<Shared, "filters">) {
  return colsFor(stripe).map((c) => (
    <Td key={c.id} className={`num text-right ${c.id === "new_mrr" ? "font-semibold text-ink" : ""} ${last ? "border-b-0" : ""}`}>
      <Value r={r} id={c.id} filters={filters} currency={currency} onBuyers={onBuyers} />
      {view.compare ? (
        <span className="block">
          <Change r={r} id={c.id} currency={currency} />
        </span>
      ) : null}
    </Td>
  ));
}

const Only = ({ label, values, change }: { label: string; values: Filters; change: Change }) => (
  <IconButton label={`Show only ${label}`} onClick={() => change(only(values))}>
    <Filter size={16} />
  </IconButton>
);
const OnlyCell = ({ r, values, change }: { r: Row; values: Filters; change: Change }) => <Td className="text-right">{r.known ? <Only label={r.label} values={values} change={change} /> : null}</Td>;

/** On a phone: the name and what it brought, then the rest in words. */
function Stacked({ r, open, onToggle, part = false, ...shared }: { r: Row; open: boolean | null; onToggle?: () => void; part?: boolean } & Shared) {
  const { view, filters, currency, stripe, change } = shared;
  const by = part ? view.then : view.by;
  return (
    <li className={part ? "py-2 pl-6" : "border-b border-line px-4 py-3 md:px-5"}>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Name r={r} by={by} open={r.known ? open : null} onToggle={onToggle} />
        </div>
        {stripe ? (
          <span className="num text-right font-semibold text-ink">
            {cellText(r.now, "new_mrr", currency)}
            {view.compare ? (
              <span className="block">
                <Change r={r} id="new_mrr" currency={currency} />
              </span>
            ) : null}
          </span>
        ) : null}
        {r.known ? <Only label={r.label} values={{ [by]: r.value }} change={change} /> : null}
      </div>
      <Facts r={r} {...shared} filters={r.known ? { ...filters, [by]: r.value } : null} />
      {open && !part ? <Parts of={r} {...shared} /> : null}
    </li>
  );
}

function Facts({ r, filters, view, currency, stripe, onBuyers }: { r: Row; filters: Filters | null } & Omit<Shared, "filters">) {
  return (
    <dl className="num mt-1 flex flex-wrap gap-x-4 gap-y-1 pl-6 text-small text-muted">
      {colsFor(stripe)
        .filter((c) => c.id !== "new_mrr")
        .map((c) => (
          <div key={c.id} className="flex gap-1">
            <dt>{c.label}</dt>
            <dd className="text-ink">
              <Value r={r} id={c.id} filters={filters} currency={currency} onBuyers={onBuyers} /> {view.compare ? <Change r={r} id={c.id} currency={currency} /> : null}
            </dd>
          </div>
        ))}
    </dl>
  );
}

/** One row, split again: the same read with that row picked. */
function Parts({ of, wide = false, ...shared }: { of: Row; wide?: boolean } & Shared) {
  const { sb, workspace } = useShell();
  const { range, site, view, change, stripe } = shared;
  const [all, setAll] = useState(false);
  const filters = withFilter(shared.filters, view.by, of.value);
  const key = `explore:${workspace.id}:${range.from}:${range.to}:${view.then}:${site ?? ""}:${filterKey(filters)}`;
  const { data, error, reload } = useLoad(() => loadExplore(sb, workspace.id, view.then, range, site, filters), key, key);
  const rows = data ? sortRows(rowsShown(data.rows, view.compare), view.sort, view.up) : [];
  const shown = all ? rows : rows.slice(0, TOP_PARTS);
  const more = rows.length > shown.length ? <More n={rows.length} onClick={() => setAll(true)} className="pl-6" /> : null;
  const wait = data ? null : error ? (
    <div className="flex flex-wrap items-center gap-3 py-2">
      <ErrorNote message={error} />
      <Button variant="secondary" onClick={reload}>
        <Refresh size={16} />
        Retry
      </Button>
    </div>
  ) : (
    <span className="bone my-2 block h-5 w-full" role="status" aria-label="Loading" />
  );
  const inside: Shared = { ...shared, filters };
  // Showing only a part picks both: the row it's in and itself.
  const both: Change = (v) => change({ [view.by]: of.value ?? "", ...v });
  if (!wide)
    return (
      <ul className="mt-2 border-l border-line" aria-label={DIMS[view.then]}>
        {wait ? <li className="pl-6">{wait}</li> : null}
        {shown.map((r) => (
          <Stacked key={same(r.value)} r={r} open={null} part {...inside} change={both} />
        ))}
        {more ? <li className="pl-6">{more}</li> : null}
      </ul>
    );
  const span = colsFor(stripe).length + 2;
  return (
    <>
      {wait ? (
        <tr>
          <Td colSpan={span}>{wait}</Td>
        </tr>
      ) : null}
      {shown.map((r) => (
        <tr key={same(r.value)} className="bg-paper">
          <Td className="pl-11">
            <Name r={r} by={view.then} open={null} />
          </Td>
          <Cells r={r} {...inside} filters={{ ...filters, [view.then]: r.value }} />
          <OnlyCell r={r} values={{ [view.then]: r.value }} change={both} />
        </tr>
      ))}
      {more ? (
        <tr className="bg-paper">
          <Td colSpan={span} className="pl-11">
            {more}
          </Td>
        </tr>
      ) : null}
    </>
  );
}
