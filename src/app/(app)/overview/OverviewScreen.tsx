"use client";

import { X } from "lucide-react";
import { Link } from "@/components/AppLink";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useShell } from "@/components/AppShell";
import { Swatch, TrafficChart } from "@/components/Chart";
import { ConnectStripe } from "@/components/ConnectStripe";
import { MomentCard } from "@/components/MomentCard";
import { CoinIcon, PeopleIcon, StarIcon, TapIcon } from "@/components/NavIcons";
import { Otto, type Mood } from "@/components/Otto";
import { filterKey, filtersFromQuery, filterText, withFilter, type BreakdownRow, type Dim, type Filters } from "@/components/breakdownState";
import { bestPeriod, celebrate, insight, kpis, league, plainLine, wholeMoney, type Kpi, type Moment, type Overview } from "@/components/overviewState";
import { RangePicker, rangeText } from "@/components/RangePicker";
import { setQuery, useRange, useSources } from "@/components/revenue";
import { isAdmin } from "@/components/shellState";
import { useSitePick } from "@/components/SitePicker";
import { dashboardState, importProgress, type Source } from "@/components/sourceState";
import { ToolIntro } from "@/components/ToolIntro";
import { Avatar, Button, buttonClass, ErrorNote, Page, useLoad, WIDE } from "@/components/ui";
import type { Site } from "@/components/visitorState";
import { loadBreakdown, loadMoment, loadOverview, useSites } from "@/components/visitors";
import { axisDate, periodLabel } from "@/lib/chart";
import { fmtMoney, fromMinor } from "@/lib/format";
import { compareLabel, defaultInterval, rangeQuery, type Range } from "@/lib/ranges";
import { Breakdowns } from "./Breakdowns";
import { GoalCard } from "./GoalCard";

// The Overview (docs/m7-visitors.md section 8): what Otto noticed, four numbers, visitors over new MRR, the goal and
// the sources that bring the most, then where visitors came from, where they are and what they use. Pressing a row there
// counts only the visitors like it, everywhere but the goal; the picks stay in the address. The first look after
// someone starts paying opens on them instead.

type Board = { o: Overview | null; sources: BreakdownRow[] };

export function OverviewScreen() {
  const { sb, workspace } = useShell();
  const src = useSources(sb, workspace.id);
  const sites = useSites(sb, workspace.id);
  const [range, setRange, now] = useRange();
  const [site, picker] = useSitePick(sites);
  const query = useSearchParams();
  const [filters, setFilters] = useState<Filters>(() => filtersFromQuery(query.toString()));
  const pick = (by: Dim, value: string | null | undefined) => {
    setFilters((f) => withFilter(f, by, value));
    setQuery(by, value === undefined ? null : (value ?? ""));
  };
  const picked = Object.entries(filters) as [Dim, string | null][];
  const ready = src.data && sites.data ? { sources: src.data.sources, currency: src.data.currency, sites: sites.data } : null;
  const empty = ready && dashboardState(ready.sources) === "none" && !ready.sites.length;
  const error = (!src.data && src.error) || (!sites.data && sites.error);
  return (
    <Page
      title="Overview"
      actions={
        ready && !empty ? (
          <>
            {picker}
            <RangePicker range={range} now={now} onChange={setRange} />
          </>
        ) : undefined
      }
      toolbar={
        ready && !empty && picked.length
          ? picked.map(([by, value]) => (
              <button key={by} type="button" onClick={() => pick(by, undefined)} className="btn edge-line inline-flex min-h-9 items-center gap-2 rounded-md border border-line bg-brand-soft px-3 py-1 text-left text-[14px] leading-5 font-semibold wrap-anywhere text-brand" aria-label={`Stop filtering by ${filterText(by, value)}`}>
                {filterText(by, value)}
                <X size={16} className="shrink-0" />
              </button>
            ))
          : undefined
      }
    >
      {empty ? (
        <ToolIntro
          drawing="revenue"
          title="See which visitors become customers"
          lead={isAdmin(workspace.role) ? "Connect Stripe, then add your website." : "Ask an owner or admin to connect Stripe."}
          action={isAdmin(workspace.role) ? <ConnectStripe /> : undefined}
        />
      ) : ready ? (
        <Numbers key={workspace.id} range={range} site={site} filters={filters} pick={pick} {...ready} />
      ) : error ? (
        <Retry
          message={error}
          onRetry={() => {
            src.reload();
            sites.reload();
          }}
        />
      ) : (
        <Skeleton />
      )}
    </Page>
  );
}

const Retry = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div className={`${WIDE} space-y-3`}>
    <ErrorNote message={message} />
    <Button variant="secondary" onClick={onRetry}>
      Retry
    </Button>
  </div>
);

function Numbers({ range, site, filters, pick, sources, sites, currency }: { range: Range; site: string | null; filters: Filters; pick: (by: Dim, value: string | null | undefined) => void; sources: Source[]; sites: Site[]; currency: string }) {
  const { sb, workspace } = useShell();
  const every = defaultInterval(range);
  const key = `overview:${workspace.id}:${range.from}:${range.to}:${every}:${site ?? ""}:${filterKey(filters)}`;
  const filtered = Object.keys(filters).length > 0;
  const { data, error, reload } = useLoad<Board>(
    async () => {
      const [o, rows] = await Promise.all([loadOverview(sb, workspace.id, range, every, site, filters), loadBreakdown(sb, workspace.id, "source", range, site, filters)]);
      return { o, sources: rows };
    },
    key,
    key,
  );
  const [moment, dismiss] = useCelebration(data?.o?.newest);
  if (moment) return <MomentCard m={moment} back={{ label: "Back to overview", onClick: dismiss }} />;
  if (!data) return error ? <Retry message={error} onRetry={reload} /> : <Skeleton />;
  if (!data.o) return <Retry message="Couldn't load the overview." onRetry={reload} />;

  const { o } = data;
  const stripe = dashboardState(sources) !== "none";
  const q = rangeQuery(range);
  const query = (extra: Record<string, string>) => {
    const p = new URLSearchParams(q);
    if (site) p.set("site", site);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    const s = p.toString();
    return s ? `?${s}` : "";
  };
  return (
    <div className={`${WIDE} space-y-5`}>
      <Says sources={sources} sites={site ? sites.filter((s) => s.id === site) : sites} stripe={stripe} o={o} rows={filtered ? [] : data.sources} href={(source) => `/visitors${query({ source })}`} />
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {kpis(o, currency, stripe).map((k) => (
          <Number key={k.id} k={k} range={range} />
        ))}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Traffic o={o} range={range} currency={currency} every={every} />
        <div className="grid gap-5">
          {/* The goal counts everyone, on every website. */}
          {stripe && !site && !filtered ? <GoalCard goal={o.goal} currency={currency} onChange={reload} /> : null}
          <League rows={data.sources} currency={currency} href={`/channels${query({ by: "source" })}`} />
        </div>
      </div>
      <Breakdowns range={range} site={site} filters={filters} pick={pick} currency={currency} stripe={stripe} />
    </div>
  );
}

/** The newest customer this browser hasn't celebrated yet, once. What it has seen is kept per workspace. The demo opens
 *  on the Overview instead, and its customers are celebrated from the feed. */
function useCelebration(newest: Overview["newest"] | undefined): [Moment | null, () => void] {
  const { sb, workspace, demo } = useShell();
  const [moment, setMoment] = useState<Moment | null>(null);
  const ws = workspace.id;
  const [id, at] = [newest?.id, newest?.at];
  useEffect(() => {
    if (newest === undefined || demo) return;
    let live = true;
    const key = `pulsearr:celebrated:${ws}`;
    try {
      const { show, mark } = celebrate(id && at ? { id, at } : null, window.localStorage.getItem(key));
      if (!show) window.localStorage.setItem(key, mark);
      else
        void loadMoment(sb, ws, show)
          .then((m) => {
            if (!live || !m) return;
            window.localStorage.setItem(key, mark);
            setMoment(m);
          })
          .catch(() => {}); // The numbers are there; the next look tries again.
    } catch {
      // A browser that keeps nothing doesn't celebrate, or it would every time.
    }
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `newest` is a new object on every load; its id and time are what count
  }, [sb, ws, demo, id, at, newest === undefined]);
  return [moment, () => setMoment(null)];
}

/** Otto and his line: first whatever stands in the way of the numbers, then the one thing worth noticing. */
function Says({ sources, sites, stripe, o, rows, href }: { sources: Source[]; sites: Site[]; stripe: boolean; o: Overview; rows: BreakdownRow[]; href: (source: string) => string }) {
  const { workspace } = useShell();
  const admin = isAdmin(workspace.role);
  const link = (to: string, label: string) => (
    <Link href={to} className={`${buttonClass("primary")} shrink-0`}>
      {label}
    </Link>
  );
  let mood: Mood = "wave";
  let text = "";
  let short = "";
  let action: React.ReactNode = null;
  // On a phone the insight stands alone, as the screen has little room.
  let quiet = false;

  const broken = sources.filter((s) => s.status === "error");
  const busy = sources.filter((s) => s.status === "importing" || s.status === "connecting");
  const top = insight(rows, o.now);
  if (broken.length) {
    mood = "worried";
    text = `${broken.map((s) => s.account_name ?? s.account_id).join(", ")} stopped syncing with Stripe.`;
    action = link("/settings/sources", "Open Sources");
  } else if (!stripe) {
    text = admin ? "Connect Stripe to see which visitors pay." : "Ask an owner or admin to connect Stripe.";
    action = admin ? <ConnectStripe /> : null;
  } else if (busy.length) {
    const progress = busy.map((s) => importProgress(s.backfill).text).filter(Boolean).join(", ");
    text = progress ? `Importing from Stripe: ${progress}` : "Importing from Stripe";
  } else if (!sites.length) {
    text = admin ? "Add your website to see which visitors pay." : "Ask an owner or admin to add your website.";
    action = admin ? link("/settings/website", "Add website") : null;
  } else if (!sites.some((s) => s.last_event_at)) {
    text = `Waiting for the first visit on ${sites.map((s) => s.domain).join(", ")}.`;
    action = admin ? link("/settings/website", "Get the code") : null;
  } else if (top) {
    ({ text, short } = top);
    action = link(href(top.source), `See ${top.source} visitors`);
    quiet = true;
  } else text = plainLine(o.now, stripe);

  return (
    <section className="flex items-center gap-4 md:gap-6" aria-label="What Otto noticed">
      <Otto mood={mood} size={150} className="max-md:size-24" />
      <div className="say flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:px-6 md:py-5">
        <p className="num min-w-0 flex-1 basis-56 text-[16px] leading-6 font-semibold wrap-anywhere text-ink max-md:basis-32 md:text-[20px] md:leading-7">
          {short ? (
            <>
              <span className="md:hidden">{short}</span>
              <span className="max-md:hidden">{text}</span>
            </>
          ) : (
            text
          )}
        </p>
        {action ? <span className={quiet ? "max-md:hidden" : ""}>{action}</span> : null}
      </div>
    </section>
  );
}

const KPI_ICON: Record<Kpi["id"], React.ReactNode> = { visitors: <PeopleIcon size={24} />, new_mrr: <CoinIcon size={24} />, rate: <StarIcon size={24} />, per_visitor: <TapIcon size={24} /> };

function Number({ k, range }: { k: Kpi; range: Range }) {
  return (
    <div className="card min-w-0 px-4 py-4 md:px-5">
      <p className="flex items-center gap-2 text-[14px] leading-5 font-semibold wrap-break-word text-muted">
        {KPI_ICON[k.id]}
        <span className="min-w-0">{k.label}</span>
      </p>
      <p className="mt-1.5 font-display text-[26px] leading-8 font-black wrap-anywhere text-ink tabular-nums md:text-[30px] md:leading-9">{k.value}</p>
      <p className={`mt-1 text-[13px] leading-[18px] wrap-break-word tabular-nums ${k.tone === "green" ? "text-success" : k.tone === "red" ? "text-danger" : "text-muted"}`}>{k.change === "—" ? "—" : `${k.change} vs. ${compareLabel(range)}`}</p>
    </div>
  );
}

function Traffic({ o, range, currency, every }: { o: Overview; range: Range; currency: string; every: ReturnType<typeof defaultInterval> }) {
  const code = currency.toUpperCase();
  const best = bestPeriod(o.series);
  const top = o.series[best];
  const money = (v: number | null) => fmtMoney(v, code);
  const bestText = top ? `Best ${every}: ${every === "month" ? periodLabel(top.period, every) : axisDate(top.period, every)}, ${money(fromMinor(top.new_mrr, code))}` : "";
  return (
    <section className="card min-w-0" aria-labelledby="traffic">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 pt-5 md:px-6">
        <h2 id="traffic" className="min-w-0 flex-1 max-sm:basis-full text-[20px] leading-7 font-black">
          Traffic and money
        </h2>
        {top ? (
          <p className="num flex items-center gap-2 text-[14px] leading-5 text-muted">
            <Swatch className="bg-sun" />
            {bestText}
          </p>
        ) : null}
      </div>
      <div className="px-4 py-5 md:px-6">
        <TrafficChart
          periods={o.series.map((p) => p.period)}
          visitors={o.series.map((p) => p.visitors)}
          money={o.series.map((p) => fromMinor(p.new_mrr, code) ?? 0)}
          best={best}
          interval={every}
          format={money}
          label={`Visitors and new MRR per ${every}, ${rangeText(range)}.${bestText ? ` ${bestText}.` : ""}`}
        />
      </div>
    </section>
  );
}

const MEDAL = ["bg-sun", "bg-silver", "bg-bronze"];

function League({ rows, currency, href }: { rows: BreakdownRow[]; currency: string; href: string }) {
  const top = league(rows);
  return (
    <section className="card min-w-0 px-5 py-5 md:px-6" aria-labelledby="league">
      <h2 id="league" className="text-[20px] leading-7 font-black">
        <Link href={href} className="rounded-xs hover:text-brand">
          Channel league
        </Link>
      </h2>
      {top.length ? (
        <ol className="mt-3 space-y-3" aria-label="Most new MRR">
          {top.map((r, i) => (
            <li key={r.label} className="flex items-center gap-3">
              <span className={`num flex size-8 shrink-0 items-center justify-center text-[15px] font-black ${MEDAL[i] ? `medal text-ink ${MEDAL[i]}` : "text-muted"}`}>{i + 1}</span>
              <Avatar square label={r.label} size={36} />
              <span className="min-w-0 flex-1 text-[15px] leading-5 font-semibold wrap-anywhere text-ink">{r.label}</span>
              <span className="num text-[15px] font-black text-ink">{wholeMoney(r.new_mrr, currency)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-[15px] text-muted">No new MRR from a known source yet</p>
      )}
    </section>
  );
}

function Skeleton() {
  return (
    <div className={`${WIDE} space-y-5`} role="status" aria-label="Loading">
      <div className="flex items-center gap-6">
        <span className="bone block size-24 shrink-0 md:size-36" />
        <span className="bone block h-20 flex-1" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="card space-y-3 px-5 py-4">
            <span className="bone block h-3 w-24" />
            <span className="bone block h-8 w-28" />
            <span className="bone block h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="card p-6">
          <span className="bone block h-[380px] w-full" />
        </div>
        <div className="card p-6">
          <span className="bone block h-[220px] w-full" />
        </div>
      </div>
    </div>
  );
}
