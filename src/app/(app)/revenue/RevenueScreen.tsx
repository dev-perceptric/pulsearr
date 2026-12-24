"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Link } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { MetricChart, MrrChart } from "@/components/Chart";
import { Plug, Refresh, StripeIcon } from "@/components/Icons";
import { StripeLogo } from "@/components/Marks";
import { RangePicker, rangeText } from "@/components/RangePicker";
import { loadSeries, loadSummary, setQuery, useRange, useSources } from "@/components/revenue";
import { isAdmin } from "@/components/shellState";
import { dashboardState, importProgress, lastSynced, type Source } from "@/components/sourceState";
import { ToolIntro } from "@/components/ToolIntro";
import { buttonClass, Button, Empty, ErrorNote, Page, Strip, StripNumber, StripSkeleton, useHeld, useLoad, WIDE } from "@/components/ui";
import { fmtAgo } from "@/lib/format";
import { changeTone, DASHBOARD_METRICS, fmtDelta, fmtPlotted, fmtTick, metricOf, MOVEMENTS, plotValue, type Metric, type MetricId, type Point, type Summary } from "@/lib/metrics";
import { openPeriod } from "@/lib/chart";
import { plainError } from "@/lib/plainError";
import { compareLabel, defaultInterval, rangeQuery, type Range } from "@/lib/ranges";

// Revenue (docs/m1-plan.md section 5): before Stripe is connected, the first screen with "Connect Stripe";
// during the first import, one progress line; after it, one card: the eight key numbers with their change, and the
// chart of the one picked (?show=). MRR comes first, with its five movements under it.

export function RevenueScreen() {
  const { sb, workspace } = useShell();
  const src = useSources(sb, workspace.id);
  const [range, setRange, now] = useRange();
  const state = src.data ? dashboardState(src.data.sources) : null;

  return (
    <Page title="Revenue" actions={state === "live" ? <RangePicker range={range} now={now} onChange={setRange} /> : undefined}>
      {!src.data ? (
        src.error ? (
          <Retry message={src.error} onRetry={src.reload} />
        ) : (
          <Skeleton />
        )
      ) : state === "none" ? (
        <ToolIntro
          scene="chart"
          title="Connect Stripe to see your MRR"
          lead={isAdmin(workspace.role) ? "Read-only access. First numbers in about 60 seconds." : "Ask an owner or admin to connect Stripe."}
          action={isAdmin(workspace.role) ? (
            <Link href="/setup/stripe" className={buttonClass()}>
              <StripeIcon />
              Connect Stripe
            </Link>
          ) : undefined}
        />
      ) : state === "importing" ? (
        <Importing sources={src.data.sources} />
      ) : state === "error" ? (
        <Empty
          scene="unplugged"
          title="Stripe needs a look"
          action={
            <Link href="/settings/sources" className={buttonClass("primary")}>
              <Plug size={16} />
              Open Sources
            </Link>
          }
        >
          {plainError(src.data.sources.find((s) => s.last_error)?.last_error ?? "", "The import stopped. Open Sources to connect again.")}
        </Empty>
      ) : (
        <Live range={range} now={now} currency={src.data.currency} sources={src.data.sources} />
      )}
    </Page>
  );
}

function Retry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={`${WIDE} space-y-3`}>
      <ErrorNote message={message} />
      <Button variant="secondary" onClick={onRetry}>
        <Refresh size={16} />
        Retry
      </Button>
    </div>
  );
}

function Importing({ sources }: { sources: Source[] }) {
  const busy = sources.filter((s) => s.status === "importing" || s.status === "connecting");
  const text = busy
    .map((s) => importProgress(s.backfill).text)
    .filter(Boolean)
    .join(", ");
  return (
    <Empty scene="coins" title="Importing from Stripe">
      <p className="num" role="status">
        {text || "Reading your Stripe account"}
      </p>
    </Empty>
  );
}

type Board = { summary: Summary; series: Partial<Record<MetricId, Point[]>> };

const SERIES: MetricId[] = [...new Set<MetricId>([...DASHBOARD_METRICS, ...MOVEMENTS.map((m) => m.id)])];

function Live({ range, now, currency, sources }: { range: Range; now: string; currency: string; sources: Source[] }) {
  const { sb, workspace } = useShell();
  const query = useSearchParams();
  const [shown, setShown] = useState<MetricId>(() => DASHBOARD_METRICS.find((id) => id === query.get("show")) ?? "mrr");
  const interval = defaultInterval(range);
  const key = `${range.from}:${range.to}:${interval}`;
  const load = useLoad<Board>(
    async () => {
      const [summary, ...lists] = await Promise.all([loadSummary(sb, workspace.id, range), ...SERIES.map((id) => loadSeries(sb, workspace.id, id, range, interval, currency))]);
      return { summary, series: Object.fromEntries(SERIES.map((id, i) => [id, lists[i]])) };
    },
    key,
    `revenue:${workspace.id}:${key}:${currency}`,
  );
  const { error, reload } = load;
  const [held, stale] = useHeld(load.data, `${workspace.id}:${currency}`);
  const data = stale && error ? null : held;
  const broken = sources.filter((s) => s.status === "error");
  const synced = lastSynced(sources);
  const q = rangeQuery(range);
  const m = metricOf(shown)!;
  const pick = (id: MetricId) => {
    setShown(id);
    setQuery("show", id === "mrr" ? null : id);
  };
  const fmt = (v: number | null) => fmtPlotted(m, v, currency);
  const tick = (v: number) => fmtTick(m, v, currency);
  const line = data?.series[shown] ?? [];
  const open = openPeriod(line.map((p) => p.period), interval, now);

  return (
    <div className={`${WIDE} space-y-6`}>
      {broken.length ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <ErrorNote message={`${broken.map((s) => s.account_name ?? s.account_id).join(", ")} stopped syncing.`} />
          </div>
          <Link href="/settings/sources" className={buttonClass("secondary")}>
            <Plug size={16} />
            Open Sources
          </Link>
        </div>
      ) : null}
      {!data ? (
        error ? (
          <Retry message={error} onRetry={reload} />
        ) : (
          <Skeleton />
        )
      ) : (
        <section className={`card ${stale ? "stale" : ""}`} aria-label="Key numbers" aria-busy={stale}>
          <Strip label="Key numbers">
            {DASHBOARD_METRICS.map((id) => (
              <MetricNumber key={id} id={id} board={data} currency={currency} range={range} picked={id === shown} onPick={() => pick(id)} />
            ))}
          </Strip>
          <div className="space-y-4 px-4 py-5 md:px-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <h2 className="text-body">{m.label}</h2>
              <p className="num text-muted">{rangeText(range)}</p>
              <Link href={`/metrics/${shown}${q ? `?${q}` : ""}`} className="ml-auto tap rounded-xs font-medium text-brand hover:underline">
                See details<span className="sr-only">: {m.label}</span>
              </Link>
            </div>
            {shown === "mrr" ? (
              <MrrChart
                periods={line.map((p) => p.period)}
                mrr={line.map((p) => p.value)}
                movements={MOVEMENTS.map((mv) => ({
                  key: mv.kind,
                  label: mv.label,
                  good: mv.good,
                  // Contraction and churn come back as positive amounts lost; they draw below zero.
                  values: (data.series[mv.id] ?? []).map((p) => (p.value == null ? null : mv.good ? p.value : -p.value)),
                }))}
                open={open}
                net={(data.series.net_new_mrr ?? []).map((p) => p.value)}
                interval={interval}
                format={fmt}
                tick={tick}
                label={`${spoken(m, data, currency, range)}, with new, expansion, reactivation, contraction and churn per period.`}
              />
            ) : (
              <MetricChart key={shown} periods={line.map((p) => p.period)} values={line.map((p) => p.value)} bars={m.flow} open={open} interval={interval} format={fmt} tick={tick} height={390} label={`${spoken(m, data, currency, range)}.`} />
            )}
          </div>
          <p className="flex min-h-12 items-center gap-2 border-t border-line px-4 py-2 text-small text-muted md:px-5">
            <StripeLogo size={16} />
            From Stripe{synced ? `, updated ${fmtAgo(synced)}` : ""}
          </p>
        </section>
      )}
    </div>
  );
}

const read = (m: Metric, b: Board, currency: string) => [plotValue(m, b.summary[m.id]?.value, currency), plotValue(m, b.summary[m.id]?.previous, currency)] as const;

/** A chart in words, for a screen reader. */
function spoken(m: Metric, b: Board, currency: string, range: Range) {
  const [value, previous] = read(m, b, currency);
  return `${m.label} ${rangeText(range)}: ${fmtPlotted(m, value, currency)}, ${fmtDelta(m, value, previous, currency)} vs. ${compareLabel(range)}`;
}

function MetricNumber({ id, board, currency, range, picked, onPick }: { id: MetricId; board: Board; currency: string; range: Range; picked: boolean; onPick: () => void }) {
  const m = metricOf(id)!;
  const [value, previous] = read(m, board, currency);
  return <StripNumber label={m.label} value={fmtPlotted(m, value, currency)} change={fmtDelta(m, value, previous, currency)} tone={changeTone(m, value, previous)} versus={`vs. ${compareLabel(range)}`} picked={picked} onPick={onPick} />;
}

const Skeleton = () => (
  <div className={WIDE} role="status" aria-label="Loading">
    <StripSkeleton rows={2} height={430} />
  </div>
);
