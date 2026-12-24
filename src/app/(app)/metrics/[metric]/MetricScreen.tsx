"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Link, useRouter } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { MetricChart } from "@/components/Chart";
import { customerPath } from "@/components/customerState";
import { Refresh, X } from "@/components/Icons";
import { StripeLogo } from "@/components/Marks";
import { RangePicker, rangeText } from "@/components/RangePicker";
import { loadMovements, loadSeries, setQuery, useRange, useSources } from "@/components/revenue";
import { lastSynced } from "@/components/sourceState";
import { Button, buttonClass, CardHead, Email, Empty, ErrorNote, Page, Segmented, Switch, Td, Th, TABLE, useHeld, useLoad, WIDE } from "@/components/ui";
import { localDay, openPeriod, periodLabel } from "@/lib/chart";
import { fmtAgo, fmtDate, fmtMoneyExact, fmtMoneySigned, fmtNum, fromMinor } from "@/lib/format";
import { alignCompare, changeTone, fmtDelta, fmtPlotted, fmtTick, metricOf, MOVEMENT_LABEL, movementTone, plotValue, type MetricId, type MovementRow } from "@/lib/metrics";
import { retryResult } from "@/lib/retry";
import { compareLabel, defaultInterval, intervalFromQuery, intervalsFor, INTERVALS, periodEnd, previousRange, rangeQuery, type Interval } from "@/lib/ranges";

// One metric (docs/m1-plan.md section 5): its value for the range and the change from the period before, one chart
// (day, week or month; the previous period dashed when compared), and for the metrics made of MRR movements, the
// customers behind the change. A click on a period lists only that period's customers.

const PAGE = 50;

export function MetricScreen({ id }: { id: MetricId }) {
  const m = metricOf(id)!;
  const { sb, workspace } = useShell();
  const router = useRouter();
  const src = useSources(sb, workspace.id);
  const currency = src.data?.currency ?? null;
  const [range, setRange, now] = useRange();
  const query = useSearchParams();
  const [every, setEvery] = useState<Interval | null>(() => intervalFromQuery(query.toString(), range));
  const allowed = intervalsFor(range);
  const interval: Interval = every && allowed.includes(every) ? every : defaultInterval(range);
  const [compare, setCompare] = useState(() => query.get("compare") === "1");
  const [picked, setPicked] = useState<number | null>(null);
  const prev = previousRange(range);

  const key = `${range.from}:${range.to}:${interval}:${currency}`;
  const chart = useLoad(
    async () => {
      if (!currency) return null;
      const win = (r: { from: string; to: string }) =>
        retryResult(() => sb.rpc("metric_window", { p_ws: workspace.id, p_metric: id, p_from: r.from, p_to: r.to })).then((x) => {
          if (x.error) throw new Error(x.error.message);
          return plotValue(m, x.data, currency);
        });
      const [value, previous, series, before] = await Promise.all([win(range), win(prev), loadSeries(sb, workspace.id, id, range, interval, currency), loadSeries(sb, workspace.id, id, prev, interval, currency)]);
      return { value, previous, series, before };
    },
    key,
    `metric:${workspace.id}:${id}:${key}`,
  );
  const moves = useLoad(async () => (m.movements ? loadMovements(sb, workspace.id, id, range) : []), `${range.from}:${range.to}`, `movements:${workspace.id}:${id}:${range.from}:${range.to}`);

  const q = rangeQuery(range);
  const [held, stale] = useHeld(chart.data, `${workspace.id}:${id}:${currency}`);
  const data = stale && chart.error ? null : held;
  const fmt = (v: number | null) => (currency ? fmtPlotted(m, v, currency) : "—");
  const tone = data ? changeTone(m, data.value, data.previous) : undefined;
  const synced = src.data ? lastSynced(src.data.sources) : null;
  const periods = data?.series.map((p) => p.period) ?? [];
  const pickedPeriod = picked != null ? periods[picked] : undefined;

  const pickRange: typeof setRange = (p, c) => {
    setPicked(null);
    setRange(p, c);
  };

  return (
    <Page
      title={m.label}
      crumbs={[{ label: "Revenue", onClick: () => router.push(`/revenue${q ? `?${q}` : ""}`) }]}
      actions={<RangePicker range={range} now={now} onChange={pickRange} />}
    >
      <div className={`${WIDE} space-y-6`}>
        {!data ? (
          chart.error || src.error ? (
            <div className="space-y-3">
              <ErrorNote message={chart.error || src.error} />
              <Button
                variant="secondary"
                onClick={() => {
                  src.reload();
                  chart.reload();
                }}
              >
                <Refresh size={16} />
                Retry
              </Button>
            </div>
          ) : (
            <div className="card" role="status" aria-label="Loading">
              <div className="flex h-24 flex-col justify-center gap-3 border-b border-line px-4 md:px-5">
                <span className="bone h-3 w-20" />
                <span className="bone h-6 w-28" />
              </div>
              <div className="px-4 py-5 md:px-5">
                <span className="bone block h-[280px] w-full" />
              </div>
            </div>
          )
        ) : (
          <section className={`card ${stale ? "stale" : ""}`} aria-label={m.label} aria-busy={stale}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line px-4 py-4 md:px-5">
              <div className="min-w-0 flex-1 basis-72 tabular-nums">
                <p className="text-muted">{rangeText(range)}</p>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-big wrap-anywhere text-ink">{fmt(data.value)}</span>
                  {data.previous != null ? (
                    <span className={`font-medium ${tone === "green" ? "text-success" : tone === "red" ? "text-danger" : "text-muted"}`}>
                      {fmtDelta(m, data.value, data.previous, currency!)}
                      <span className="font-normal text-muted">
                        {" "}
                        from {fmt(data.previous)}, {compareLabel(range)}
                      </span>
                    </span>
                  ) : null}
                </p>
              </div>
              <label className="flex items-center gap-2">
                <Switch
                  on={compare}
                  label="Compare to previous period"
                  onChange={(v) => {
                    setCompare(v);
                    setQuery("compare", v ? "1" : null);
                  }}
                />
                Compare
              </label>
              <Segmented
                label="Interval"
                value={interval}
                options={INTERVALS.filter((i) => allowed.includes(i.value))}
                onChange={(v) => {
                  setEvery(v);
                  setPicked(null);
                  setQuery("every", v);
                }}
              />
            </div>
            <div className="px-4 py-5 md:px-5">
              <MetricChart
                periods={periods}
                values={data.series.map((p) => p.value)}
                compare={compare ? alignCompare(data.series, data.before) : null}
                comparePeriods={data.before.map((p) => p.period)}
                bars={m.flow}
                open={openPeriod(periods, interval, now)}
                interval={interval}
                format={fmt}
                tick={(v) => (currency ? fmtTick(m, v, currency) : "")}
                delta={(v, p) => ({ text: fmtDelta(m, v, p, currency!), tone: changeTone(m, v, p) })}
                label={`${m.label} by ${interval}, ${rangeText(range)}: ${fmt(data.value)}, ${fmtDelta(m, data.value, data.previous, currency!)} vs. ${compareLabel(range)}.`}
                onPick={m.movements ? (i) => setPicked((p) => (p === i ? null : i)) : undefined}
                picked={picked}
              />
            </div>
            <p className="flex min-h-12 items-center gap-2 border-t border-line px-4 py-2 text-small text-muted md:px-5">
              <StripeLogo size={16} />
              From Stripe{synced ? `, updated ${fmtAgo(synced)}` : ""}
            </p>
          </section>
        )}
        {m.movements && currency ? (
          <Movements
            rows={moves.data}
            error={moves.error}
            onRetry={moves.reload}
            currency={currency}
            filter={pickedPeriod ? { from: pickedPeriod, to: periodEnd(pickedPeriod, interval), label: periodLabel(pickedPeriod, interval) } : null}
            onClear={() => setPicked(null)}
          />
        ) : null}
      </div>
    </Page>
  );
}

function Movements({ rows, error, onRetry, currency, filter, onClear }: { rows: MovementRow[] | null; error: string; onRetry: () => void; currency: string; filter: { from: string; to: string; label: string } | null; onClear: () => void }) {
  const [shown, setShown] = useState(PAGE);
  const list = useMemo(() => (rows ?? []).filter((r) => !filter || (r.day >= filter.from && r.day <= filter.to)), [rows, filter]);
  const code = currency.toUpperCase();
  const money = (n: number) => fmtMoneyExact(fromMinor(n, code), code);
  const signed = (n: number) => fmtMoneySigned(fromMinor(n, code), code);
  return (
    <section className="card" aria-labelledby="movers">
      <CardHead id="movers" title={<>Customers behind the change {rows ? <span className="num font-normal text-muted">{fmtNum(list.length)}</span> : null}</>}>
        {filter ? (
          <button type="button" className={buttonClass("soft")} onClick={onClear} aria-label={`${filter.label}: show every period`}>
            {filter.label}
            <X size={16} />
          </button>
        ) : null}
      </CardHead>
      {!rows ? (
        error ? (
          <div className="space-y-3 p-5">
            <ErrorNote message={error} />
            <Button variant="secondary" onClick={onRetry}>
              <Refresh size={16} />
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-3 p-5" role="status" aria-label="Loading">
            {[0, 1, 2].map((i) => (
              <span key={i} className="bone block h-3 w-full" />
            ))}
          </div>
        )
      ) : !list.length ? (
        <Empty compact scene="quiet" title={filter ? "No customers moved in this period" : "No customers moved in this range"} />
      ) : (
        <>
          <ul className="lg:hidden" aria-label="Customers">
            {list.slice(0, shown).map((r, i) => (
              <li key={`${r.source_id}:${r.customer_id}:${r.at}:${r.kind}:${i}`} className="space-y-1 border-b border-line px-4 py-3 md:px-5 last:border-b-0">
                <Link href={customerPath(r.source_id, r.customer_id)} className="block rounded-xs text-body wrap-anywhere text-ink hover:text-brand">{r.customer_name ?? r.customer_email ?? r.customer_id}</Link>
                {r.customer_name && r.customer_email ? <p className="text-small wrap-anywhere text-muted"><Email>{r.customer_email}</Email></p> : null}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="num text-small text-muted">{fmtDate(localDay(r.day))}</span>
                  <span className="text-small text-muted">{MOVEMENT_LABEL[r.kind]}</span>
                  <span className={`num ml-auto text-body ${movementTone(r.kind) === "green" ? "text-success" : "text-danger"}`}>{signed(r.amount)}</span>
                </div>
                <p className="num text-right text-small text-muted">
                  {money(r.mrr_before)} → {money(r.mrr_after)}
                </p>
              </li>
            ))}
          </ul>
          <div className="hidden lg:block">
            <table className={TABLE}>
              <thead>
                <tr>
                  <Th className="w-32">Date</Th>
                  <Th>Customer</Th>
                  <Th className="w-32">Movement</Th>
                  <Th className="w-36 text-right">Change</Th>
                  <Th className="w-56 text-right">MRR</Th>
                </tr>
              </thead>
              <tbody>
                {list.slice(0, shown).map((r, i) => (
                  <tr key={`${r.source_id}:${r.customer_id}:${r.at}:${r.kind}:${i}`} className="row-hover">
                    <Td className="num whitespace-nowrap text-muted">{fmtDate(localDay(r.day))}</Td>
                    <Td>
                      <Link href={customerPath(r.source_id, r.customer_id)} className="block rounded-xs wrap-anywhere text-ink hover:text-brand">{r.customer_name ?? r.customer_email ?? r.customer_id}</Link>
                      {r.customer_name && r.customer_email ? <span className="block text-small wrap-anywhere text-muted"><Email>{r.customer_email}</Email></span> : null}
                    </Td>
                    <Td>{MOVEMENT_LABEL[r.kind]}</Td>
                    <Td className={`num text-right ${movementTone(r.kind) === "green" ? "text-success" : "text-danger"}`}>{signed(r.amount)}</Td>
                    <Td className="num text-right text-muted">
                      {money(r.mrr_before)} → <span className="text-ink">{money(r.mrr_after)}</span>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {list.length > shown ? (
            <div className="flex justify-center border-t border-line p-3">
              <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>
                Show more
              </Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
