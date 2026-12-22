"use client";

import { ArrowRight, Globe, Plug, Refresh, StripeIcon, X } from "@/components/Icons";
import { Link } from "@/components/AppLink";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useShell } from "@/components/AppShell";
import { TrafficChart } from "@/components/Chart";
import { DimIcon, MetricIcon, SourceIcon } from "@/components/Marks";
import { MomentCard } from "@/components/MomentCard";
import { HoverTip } from "@/components/Floating";
import { Otto, type Mood } from "@/components/Otto";
import { filterKey, filtersFromQuery, filterText, withFilter, type BreakdownRow, type Dim, type Filters } from "@/components/breakdownState";
import { bestPeriod, celebrate, insight, kpis, plainLine, quietScene, type Kpi, type Moment, type Overview } from "@/components/overviewState";
import { RangePicker, rangeText } from "@/components/RangePicker";
import { setQuery, useRange, useSources } from "@/components/revenue";
import { isAdmin } from "@/components/shellState";
import { useSitePick } from "@/components/SitePicker";
import { dashboardState, importProgress, type Source } from "@/components/sourceState";
import { ToolIntro } from "@/components/ToolIntro";
import { Button, buttonClass, Empty, ErrorNote, Page, useLoad, WIDE } from "@/components/ui";
import type { Site } from "@/components/visitorState";
import { loadBreakdown, loadMoment, loadOverview, useSites } from "@/components/visitors";
import { fmtMoney, fromMinor } from "@/lib/format";
import { compareLabel, defaultInterval, rangeQuery, type Range } from "@/lib/ranges";
import { Breakdowns } from "./Breakdowns";
import { Goal } from "./Goal";

// The Overview (docs/m7-visitors.md section 8): what Otto noticed, four numbers on a blue band, the goal, visitors over
// new MRR, then where visitors came from, where they are and what they use. Pressing a row there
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
              <button key={by} type="button" onClick={() => pick(by, undefined)} className="btn inline-flex min-h-8 items-center gap-2 rounded-md bg-brand-soft px-3 py-1 text-left text-[14px] leading-5 font-medium wrap-anywhere text-brand" aria-label={`Stop filtering by ${filterText(by, value)}`}>
                <DimIcon by={by} value={value} size={16} className="" />
                {filterText(by, value)}
                <X size={16} className="shrink-0" />
              </button>
            ))
          : undefined
      }
    >
      {empty ? (
        <ToolIntro
          scene="chart"
          title="See which visitors become customers"
          lead={isAdmin(workspace.role) ? "Connect Stripe and add your website. It takes a few minutes." : "Ask an owner or admin to connect Stripe."}
          action={
            isAdmin(workspace.role) ? (
              <Link href="/setup" className={buttonClass()}>
                Start setup
                <ArrowRight size={16} />
              </Link>
            ) : undefined
          }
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
      <Refresh size={16} />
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
  const mine = site ? sites.filter((s) => s.id === site) : sites;
  const gap = quietScene(mine, o.now, filtered);
  // Two empty charts say nothing, so Otto takes their place too.
  const flat = Boolean(gap) && o.series.every((p) => !p.visitors && !p.new_mrr);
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
    <div className={`${WIDE} space-y-6`}>
      <Says face={!gap} sources={sources} stripe={stripe} o={o} rows={filtered ? [] : data.sources} href={(source) => `/visitors${query({ source })}`} />
      <ul className="band on-dark grid grid-cols-2 gap-x-6 gap-y-4 px-5 py-5 md:px-8 md:py-6 lg:grid-cols-4" aria-label="Key numbers">
        {kpis(o, currency, stripe).map((k) => (
          <Number key={k.id} k={k} range={range} />
        ))}
      </ul>
      {/* The goal counts everyone, on every website. */}
      {stripe && !site && !filtered ? <Goal goal={o.goal} currency={currency} onChange={reload} /> : null}
      {flat ? null : <Traffic o={o} range={range} currency={currency} every={every} />}
      {gap ? (
        <div className="border-t border-line">
          <Nothing gap={gap} sites={mine} />
        </div>
      ) : (
        <Breakdowns range={range} site={site} filters={filters} pick={pick} currency={currency} stripe={stripe} />
      )}
    </div>
  );
}

/** What stands where the breakdowns would, when there's nobody to break down: Otto, why, and what to do about it. */
function Nothing({ gap, sites }: { gap: "site" | "waiting" | "quiet" | "search"; sites: Site[] }) {
  const { workspace } = useShell();
  const admin = isAdmin(workspace.role);
  const go = (href: string, label: string, icon: React.ReactNode) =>
    admin ? (
      <Link href={href} className={buttonClass()}>
        {icon}
        {label}
      </Link>
    ) : undefined;
  if (gap === "site")
    return (
      <Empty compact scene="people" title="See which visitors pay" action={go("/setup/website", "Add website", <Globe size={16} />)}>
        {admin ? "Add your website to see who comes, and from where." : "Ask an owner or admin to add your website."}
      </Empty>
    );
  if (gap === "waiting")
    return (
      <Empty compact scene="waiting" title="Waiting for the first visit" action={go(`/setup/website?step=visit&site=${sites[0]!.id}`, "Finish setup", <ArrowRight size={16} />)}>
        This page fills in when someone opens {sites.map((s) => s.domain).join(", ")}.
      </Empty>
    );
  return <Empty compact scene={gap} title={gap === "search" ? "Nobody matches" : "No visitors in this range"} />;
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

/** Otto and his line: first whatever stands in the way of the numbers, then the one thing worth noticing. His face steps
 *  aside when he stands further down the page. */
function Says({ face, sources, stripe, o, rows, href }: { face: boolean; sources: Source[]; stripe: boolean; o: Overview; rows: BreakdownRow[]; href: (source: string) => string }) {
  const { workspace } = useShell();
  const admin = isAdmin(workspace.role);
  const link = (to: string, label: string, icon: React.ReactNode) => (
    <Link href={to} className="inline-flex items-center gap-1.5 rounded-xs font-medium text-brand hover:underline">
      {icon}
      {label}
    </Link>
  );
  let mood: Mood = "calm";
  let text = "";
  let action: React.ReactNode = null;

  const broken = sources.filter((s) => s.status === "error");
  const busy = sources.filter((s) => s.status === "importing" || s.status === "connecting");
  const top = insight(rows, o.now);
  if (broken.length) {
    mood = "worried";
    text = `${broken.map((s) => s.account_name ?? s.account_id).join(", ")} stopped syncing with Stripe.`;
    action = link("/settings/sources", "Open Sources", <Plug size={16} />);
  } else if (!stripe) {
    text = admin ? "Connect Stripe to see which visitors pay." : "Ask an owner or admin to connect Stripe.";
    action = admin ? link("/setup/stripe", "Connect Stripe", <StripeIcon size={16} />) : null;
  } else if (busy.length) {
    const progress = busy.map((s) => importProgress(s.backfill).text).filter(Boolean).join(", ");
    text = progress ? `Importing from Stripe: ${progress}` : "Importing from Stripe";
  } else if (top) {
    text = top.text;
    action = link(href(top.source), `See ${top.source} visitors`, <SourceIcon label={top.source} size={16} />);
  } else text = plainLine(o.now, stripe);

  return (
    <section className="flex items-start gap-4 md:items-center" aria-label="What Otto noticed">
      {face ? <Otto mood={mood} size={44} /> : null}
      <p className="num flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5 text-[16px] leading-6 text-ink md:text-[17px]">
        <span className="wrap-anywhere">{text}</span>
        {action}
      </p>
    </section>
  );
}

/** One number on the blue band, its change beside it. What it's compared with shows on hover and focus. */
function Number({ k, range }: { k: Kpi; range: Range }) {
  const versus = `vs. ${compareLabel(range)}`;
  return (
    <li className="min-w-0">
      <p className="flex items-center gap-1.5 text-[14px] leading-5 text-on-blue">
        <MetricIcon id={k.id} />
        <span className="min-w-0 wrap-break-word">{k.label}</span>
      </p>
      <p className="mt-0.5 flex items-baseline gap-x-2.5 tabular-nums max-md:flex-col md:flex-wrap">
        <span className="text-[26px] leading-9 font-medium tracking-[-0.025em] wrap-anywhere md:text-[32px] md:leading-10">{k.value}</span>
        {k.change === "—" ? null : (
          <span tabIndex={0} className="rounded-xs text-[14px] leading-5 text-on-blue">
            {k.change}
            <span className="sr-only"> {versus}</span>
            <HoverTip text={versus} placement="top" />
          </span>
        )}
      </p>
    </li>
  );
}

function Traffic({ o, range, currency, every }: { o: Overview; range: Range; currency: string; every: ReturnType<typeof defaultInterval> }) {
  const code = currency.toUpperCase();
  return (
    <TrafficChart
      periods={o.series.map((p) => p.period)}
      visitors={o.series.map((p) => p.visitors)}
      money={o.series.map((p) => fromMinor(p.new_mrr, code) ?? 0)}
      best={bestPeriod(o.series)}
      interval={every}
      format={(v) => fmtMoney(v, code)}
      label={`Visitors and new MRR per ${every}, ${rangeText(range)}`}
    />
  );
}

function Skeleton() {
  return (
    <div className={`${WIDE} space-y-6`} role="status" aria-label="Loading">
      <div className="flex items-center gap-4">
        <span className="bone tile-round block size-11 shrink-0" />
        <span className="bone block h-4 w-2/3" />
      </div>
      <span className="bone block h-[196px] w-full md:h-[104px]" />
      <span className="bone block h-3 w-1/2" />
      <span className="bone block h-[360px] w-full" />
    </div>
  );
}
