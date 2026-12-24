"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { areaPath, axisDate, barGeometry, labelIndices, linePath, nearestIndex, niceTicks, periodLabel, scale, stack } from "@/lib/chart";
import { fmtNum } from "@/lib/format";
import type { Interval } from "@/lib/ranges";
import { Floating } from "./Floating";

// The hand-drawn charts (docs/brand.md, "The app's look"): thin blue lines and blue bars, a lighter bar for
// the period still going, the previous period as a dashed sky line, hairline gridlines, axis labels in muted through
// format.ts. Visitors are always pale blue and money full blue. Hover (or the arrow keys once focused) shows one tooltip on the floating layer with the date, each
// value and the change. Each chart is an image with a spoken summary.

/** The width of a box, kept up to date as it resizes. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([e]) => e && setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Room for the gridlines' numbers on the left, which start on the card's own text edge. */
const PAD = { left: 64, right: 0, top: 12, bottom: 28 };

type Hover = { i: number; x: number; y: number } | null;

/** Hover and arrow-key focus over a row of points. */
function useHover(xs: number[], top: number) {
  const [hover, setHover] = useState<Hover>(null);
  const at = (i: number) => (i >= 0 && i < xs.length ? { i, x: xs[i]!, y: top } : null);
  const handlers = {
    onPointerMove: (e: React.PointerEvent<SVGSVGElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      const i = nearestIndex(xs, e.clientX - r.left);
      if (i !== hover?.i) setHover(at(i));
    },
    onPointerLeave: () => setHover(null),
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End" && e.key !== "Escape") return;
    e.preventDefault();
    if (e.key === "Escape") return setHover(null);
    const last = xs.length - 1;
    const cur = hover?.i ?? (e.key === "ArrowLeft" ? last + 1 : -1);
    const next = e.key === "Home" ? 0 : e.key === "End" ? last : Math.max(0, Math.min(last, cur + (e.key === "ArrowLeft" ? -1 : 1)));
    setHover(at(next));
  };
  return { hover, setHover, handlers, keys };
}

/** The tooltip, on the floating layer, above the point being looked at. */
function ChartTip({ hover, children }: { hover: NonNullable<Hover>; children: React.ReactNode }) {
  const mark = useRef<HTMLSpanElement>(null);
  return (
    <>
      <span ref={mark} aria-hidden="true" className="pointer-events-none absolute size-px" style={{ left: hover.x, top: hover.y }} />
      <Floating anchor={mark} placement="top" gap={8} passive role="tooltip" track={`${hover.x}:${hover.y}`} className="min-w-44 rounded-md border border-line bg-panel px-3 py-2 text-small text-ink shadow-pop">
        {children}
      </Floating>
    </>
  );
}

const TipDate = ({ period, interval, open }: { period: string; interval: Interval; open: boolean }) => (
  <p className="mb-1 font-medium">
    {periodLabel(period, interval)}
    {open ? <span className="font-normal text-muted">, so far</span> : null}
  </p>
);

/** One row in a tooltip: a swatch, the name, the value on the right. */
export function TipRow({ swatch, label, value, tone }: { swatch?: React.ReactNode; label: string; value: string; tone?: "green" | "red" }) {
  return (
    <div className="flex min-w-0 items-center gap-2 py-1">
      {swatch ?? null}
      <span className="min-w-0 flex-1 wrap-break-word text-muted">{label}</span>
      <span className={`num font-medium ${tone === "green" ? "text-success" : tone === "red" ? "text-danger" : "text-ink"}`}>{value}</span>
    </div>
  );
}

const DeltaRow = ({ d }: { d: { text: string; tone?: "green" | "red" } }) => <TipRow label="Change" value={d.text} tone={d.tone} />;

/** A small tile in a series' color, for tooltips and legends. */
export function Swatch({ className, dashed = false }: { className: string; dashed?: boolean }) {
  return dashed ? <span aria-hidden="true" className={`inline-block h-0 w-3 shrink-0 border-t-2 border-dashed ${className}`} /> : <span aria-hidden="true" className={`inline-block size-[10px] shrink-0 rounded-[2px] ${className}`} />;
}

function YAxis({ ticks, y, width, format }: { ticks: number[]; y: (v: number) => number; width: number; format: (v: number) => string }) {
  return (
    <g aria-hidden="true">
      {ticks.map((t, i) => (
        <g key={t}>
          <line x1={PAD.left} x2={width - PAD.right} y1={Math.round(y(t)) + 0.5} y2={Math.round(y(t)) + 0.5} className={t === 0 || i === 0 ? "stroke-line-strong" : "stroke-line"} strokeWidth={1} />
          <text x={0} y={y(t)} dy="0.32em" className="fill-muted text-small tabular-nums">
            {format(t)}
          </text>
        </g>
      ))}
    </g>
  );
}

function XAxis({ periods, xs, width, height, interval }: { periods: string[]; xs: number[]; width: number; height: number; interval: Interval }) {
  const plot = width - PAD.left - PAD.right;
  const idx = labelIndices(periods.length, Math.max(2, Math.floor(plot / 76)));
  return (
    <g aria-hidden="true">
      {idx.map((i) => (
        <text key={i} x={xs[i]} y={height - 8} textAnchor={idx.length > 1 && i === idx[idx.length - 1] && xs[i]! > width - 40 ? "end" : "middle"} className="fill-muted text-small tabular-nums">
          {axisDate(periods[i]!, interval)}
        </text>
      ))}
    </g>
  );
}

const centers = (n: number, width: number) => {
  const { slot } = barGeometry(Math.max(0, width - PAD.left - PAD.right), n);
  return Array.from({ length: n }, (_, i) => PAD.left + slot * (i + 0.5));
};

/** Bars never get fat when there are few of them. */
const MAX_BAR = 24;
const barWidth = (n: number, width: number) => Math.min(MAX_BAR, barGeometry(Math.max(0, width - PAD.left - PAD.right), n).bar * 0.8);

/** A bar from the zero line to its value: small round corners at the value, square on the line. */
function barPath(x: number, w: number, from: number, to: number) {
  const h = Math.max(1, Math.abs(to - from));
  const r = Math.min(3, w / 3, h);
  const up = to <= from ? -1 : 1;
  return `M${x - w / 2} ${from}v${up * (h - r)}q0 ${up * r} ${r} ${up * r}h${w - 2 * r}q${r} 0 ${r} ${-up * r}v${-up * (h - r)}z`;
}

const lastIndex = (values: (number | null)[]) => {
  for (let i = values.length - 1; i >= 0; i--) if (values[i] != null) return i;
  return -1;
};

export type MetricChartProps = {
  /** Each period's first day. */
  periods: string[];
  values: (number | null)[];
  /** The previous period, lined up period by period, drawn as a dashed line. */
  compare?: (number | null)[] | null;
  comparePeriods?: string[];
  bars: boolean;
  interval: Interval;
  format: (v: number | null) => string;
  /** The same beside a gridline, where there's less room. */
  tick?: (v: number) => string;
  /** The change from the previous period's value, for the tooltip. */
  delta?: (v: number | null, prev: number | null) => { text: string; tone?: "green" | "red" };
  /** The spoken summary. */
  label: string;
  /** The period that's still going (`openPeriod`), drawn lighter. */
  open?: number;
  height?: number;
  /** A click on a period (opens the customers behind it). */
  onPick?: (i: number) => void;
  picked?: number | null;
  /** What the values are, in the tooltip. */
  name?: string;
  /** Counts of visits are pale blue; money is full blue. */
  visits?: boolean;
};

/** One metric over time: bars for a sum per period, a line for a level or a rate. */
export function MetricChart({ periods, values, compare, comparePeriods, bars, interval, format, tick = format, delta, label, open = -1, height = 280, onPick, picked = null, name = "This period", visits = false }: MetricChartProps) {
  const [box, width] = useWidth<HTMLDivElement>();
  const n = periods.length;
  const xs = centers(n, width);
  const all = [...values, ...(compare ?? [])].filter((v): v is number => v != null);
  const ticks = niceTicks(all.length ? Math.min(...all) : 0, all.length ? Math.max(...all) : 0, 4, bars);
  const y = scale(ticks[0]!, ticks[ticks.length - 1]!, height - PAD.bottom, PAD.top);
  const { hover, handlers, keys } = useHover(xs, PAD.top);
  const bar = barWidth(n, width);
  const current = lastIndex(values);
  // Bars grow from zero; a line's area fills down to the bottom of the axis.
  const y0 = bars ? y(0) : y(ticks[0]!);
  const ys = values.map((v) => (v == null ? null : y(v)));
  const shown = hover?.i ?? null;

  return (
    <div ref={box} className="relative w-full" tabIndex={n ? 0 : -1} onKeyDown={keys} role="group">
      {width > 0 ? (
        <svg width={width} height={height} role="img" aria-label={label} overflow="visible" className={`block select-none ${onPick ? "cursor-pointer" : ""}`} {...handlers} onClick={(e) => onPick && n && onPick(nearestIndex(xs, e.clientX - e.currentTarget.getBoundingClientRect().left))}>
          <YAxis ticks={ticks} y={y} width={width} format={tick} />
          {shown != null ? <line x1={xs[shown]} x2={xs[shown]} y1={PAD.top} y2={height - PAD.bottom} className="stroke-line-strong" strokeWidth={1} aria-hidden="true" /> : null}
          {bars ? (
            <g aria-hidden="true">
              {values.map((v, i) =>
                v == null || v === 0 ? null : (
                  <path key={i} d={barPath(xs[i]!, bar, y0, y(v))} className={visits ? "fill-visits" : "fill-brand"} opacity={picked != null && picked !== i ? 0.3 : i === open ? 0.6 : 1} />
                ),
              )}
            </g>
          ) : (
            <g aria-hidden="true">
              <path d={areaPath(xs, ys, y0)} className="fill-brand" opacity={0.1} />
              <path d={linePath(xs, ys)} className="fill-none stroke-brand" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          )}
          {compare ? <path d={linePath(xs, compare.map((v) => (v == null ? null : y(v))))} aria-hidden="true" className="fill-none stroke-sky" strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" strokeLinejoin="round" /> : null}
          {!bars && current >= 0 ? <circle cx={xs[current]} cy={ys[current]!} r={5} className="fill-brand stroke-white" strokeWidth={2} aria-hidden="true" /> : null}
          {!bars && shown != null && shown !== current && ys[shown] != null ? <circle cx={xs[shown]} cy={ys[shown]!} r={5} className="fill-brand stroke-white" strokeWidth={2} aria-hidden="true" /> : null}
          {!bars && picked != null && ys[picked] != null ? <circle cx={xs[picked]} cy={ys[picked]!} r={8} className="fill-none stroke-brand" strokeWidth={2} aria-hidden="true" /> : null}
          <XAxis periods={periods} xs={xs} width={width} height={height} interval={interval} />
        </svg>
      ) : (
        <div style={{ height }} />
      )}
      {hover ? (
        <ChartTip hover={hover}>
          <TipDate period={periods[hover.i]!} interval={interval} open={hover.i === open} />
          <TipRow swatch={<Swatch className={`${visits ? "bg-visits" : "bg-brand"} ${bars && hover.i === open ? "opacity-60" : ""}`} />} label={name} value={format(values[hover.i] ?? null)} />
          {compare ? (
            <>
              <TipRow swatch={<Swatch className="border-sky" dashed />} label={comparePeriods?.[hover.i] ? periodLabel(comparePeriods[hover.i]!, interval) : "Previous period"} value={format(compare[hover.i] ?? null)} />
              {delta ? <DeltaRow d={delta(values[hover.i] ?? null, compare[hover.i] ?? null)} /> : null}
            </>
          ) : null}
        </ChartTip>
      ) : null}
    </div>
  );
}

export type MovementSeries = { key: string; label: string; good: boolean; values: (number | null)[] };

// Shades within blue and red tell the kinds apart; the color says whether MRR came in or went out.
const SHADE: Record<string, number> = { new: 1, expansion: 0.7, reactivation: 0.45, contraction: 0.55, churn: 1 };
const shadeOf = (key: string) => SHADE[key] ?? 1;

/** The MRR line over its five movement bars (in above zero, out below), with a mark in ink where each period came out. One
 *  hover for both. */
export function MrrChart({ periods, mrr, movements, net, open = -1, interval, format, tick, label }: { open?: number; periods: string[]; mrr: (number | null)[]; movements: MovementSeries[]; net: (number | null)[]; interval: Interval; format: (v: number | null) => string; tick: (v: number) => string; label: string }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const n = periods.length;
  const xs = centers(n, width);
  const topH = 220;
  const barH = 170;
  const gap = 8;
  const { hover, handlers, keys } = useHover(xs, PAD.top);

  // The MRR line.
  const mrrVals = mrr.filter((v): v is number => v != null);
  const t1 = niceTicks(mrrVals.length ? Math.min(...mrrVals) : 0, mrrVals.length ? Math.max(...mrrVals) : 0, 4, false);
  const y1 = scale(t1[0]!, t1[t1.length - 1]!, topH - 16, PAD.top);
  const ys = mrr.map((v) => (v == null ? null : y1(v)));
  const current = lastIndex(mrr);

  // The movements, stacked per period.
  const stacks = periods.map((_, i) => stack(movements.map((m) => ({ key: m.key, value: m.values[i] ?? null }))));
  const ends = stacks.flatMap((s) => s.flatMap((g) => [g.from, g.to])).concat(net.filter((v): v is number => v != null));
  const t2 = niceTicks(Math.min(0, ...ends), Math.max(0, ...ends), 4);
  const top2 = topH + gap;
  const y2 = scale(t2[0]!, t2[t2.length - 1]!, top2 + barH - PAD.bottom, top2 + PAD.top);
  const bar = barWidth(n, width);
  const height = top2 + barH;
  const good = new Map(movements.map((m) => [m.key, m.good]));

  return (
    <div ref={box} className="relative w-full" tabIndex={n ? 0 : -1} onKeyDown={keys} role="group">
      {width > 0 ? (
        <svg width={width} height={height} role="img" aria-label={label} overflow="visible" className="block select-none" {...handlers}>
          <YAxis ticks={t1} y={y1} width={width} format={tick} />
          <YAxis ticks={t2} y={y2} width={width} format={tick} />
          {hover ? <line x1={hover.x} x2={hover.x} y1={PAD.top} y2={height - PAD.bottom} className="stroke-line-strong" strokeWidth={1} aria-hidden="true" /> : null}
          <g aria-hidden="true">
            <path d={areaPath(xs, ys, y1(t1[0]!))} className="fill-brand" opacity={0.1} />
            <path d={linePath(xs, ys)} className="fill-none stroke-brand" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {current >= 0 ? <circle cx={xs[current]} cy={ys[current]!} r={5} className="fill-brand stroke-white" strokeWidth={2} /> : null}
            {hover && hover.i !== current && ys[hover.i] != null ? <circle cx={xs[hover.i]} cy={ys[hover.i]!} r={5} className="fill-brand stroke-white" strokeWidth={2} /> : null}
          </g>
          <g aria-hidden="true">
            {stacks.map((segs, i) =>
              segs.map((s) => (
                <rect
                  key={`${i}:${s.key}`}
                  x={xs[i]! - bar / 2}
                  width={bar}
                  y={Math.min(y2(s.from), y2(s.to))}
                  height={Math.max(1, Math.abs(y2(s.to) - y2(s.from)))}
                  rx={Math.min(2, bar / 3)}
                  className={good.get(s.key) ? "fill-brand" : "fill-danger"}
                  opacity={shadeOf(s.key) * (i === open ? 0.6 : 1)}
                />
              )),
            )}
            {net.map((v, i) => (v ? <rect key={i} x={xs[i]! - bar / 2 - 2} y={y2(v) - 1} width={bar + 4} height={2} className="fill-ink" /> : null))}
          </g>
          <XAxis periods={periods} xs={xs} width={width} height={height} interval={interval} />
        </svg>
      ) : (
        <div style={{ height: topH + gap + barH }} />
      )}
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-small text-muted" aria-label="Legend">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-[2px] w-3 shrink-0 bg-brand" />
          MRR
        </li>
        {movements.map((m) => (
          <li key={m.key} className="flex items-center gap-2">
            <span aria-hidden="true" className={`inline-block size-[10px] shrink-0 rounded-[2px] ${m.good ? "bg-brand" : "bg-danger"}`} style={{ opacity: shadeOf(m.key) }} />
            {m.label}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="inline-block h-[2px] w-3 shrink-0 bg-ink" />
          Net
        </li>
      </ul>
      {hover ? (
        <ChartTip hover={hover}>
          <TipDate period={periods[hover.i]!} interval={interval} open={hover.i === open} />
          <TipRow swatch={<span aria-hidden="true" className="inline-block h-[2px] w-3 shrink-0 bg-brand" />} label="MRR" value={format(mrr[hover.i] ?? null)} />
          {movements.map((m) => (
            <TipRow key={m.key} swatch={<span aria-hidden="true" className={`inline-block size-[10px] shrink-0 rounded-[2px] ${m.good ? "bg-brand" : "bg-danger"}`} style={{ opacity: shadeOf(m.key) }} />} label={m.label} value={format(m.values[hover.i] ?? null)} />
          ))}
          <TipRow swatch={<span aria-hidden="true" className="inline-block h-[2px] w-3 shrink-0 bg-ink" />} label="Net" value={format(net[hover.i] ?? null)} tone={(net[hover.i] ?? 0) > 0 ? "green" : (net[hover.i] ?? 0) < 0 ? "red" : undefined} />
        </ChartTip>
      ) : null}
    </div>
  );
}

/** The number at a chart's highest point, centered over it and kept inside the chart. */
function PeakLabel({ x, y, width, children }: { x: number; y: number; width: number; children: string }) {
  const half = children.length * 3.6;
  return (
    <text x={Math.min(Math.max(x, PAD.left + half), width - PAD.right - half)} y={y} textAnchor="middle" paintOrder="stroke" strokeWidth={4} strokeLinejoin="round" className="fill-ink stroke-white text-small font-medium tabular-nums">
      {children}
    </text>
  );
}

/** Visitors as a line over new MRR as bars, on the same days with one hover for both. The highest point of each
 *  has its number written on it. The period still going is dotted, since more visitors are on their way. */
export function TrafficChart({ periods, visitors, money, best, open = -1, interval, format, tick, label }: { periods: string[]; visitors: (number | null)[]; money: number[]; best: number; open?: number; interval: Interval; format: (v: number | null) => string; tick: (v: number) => string; label: string }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const xs = centers(periods.length, width);
  const { hover, handlers, keys } = useHover(xs, 32);
  const bar = barWidth(periods.length, width);
  // Each half: its name, then its plot.
  const [top1, end1, top2, end2] = [36, 176, 244, 344];
  const height = end2 + PAD.bottom;
  const seen = visitors.filter((v): v is number => v != null);
  // With nothing to draw, only the zero line shows.
  const ticks = (max: number) => (max > 0 ? niceTicks(0, max, 3) : [0]);
  const t1 = ticks(Math.max(0, ...seen)).filter(Number.isInteger);
  const y1 = scale(0, Math.max(1, t1[t1.length - 1]!, ...seen), end1, top1);
  const t2 = ticks(Math.max(0, ...money));
  const y2 = scale(0, t2[t2.length - 1]! || 1, end2, top2);
  const ys = visitors.map((v) => (v == null ? null : y1(v)));
  const over = ys.map((v, i) => (i === open ? null : v));
  const going = open > 0 && ys[open] != null && ys[open - 1] != null ? linePath(xs.slice(open - 1, open + 1), ys.slice(open - 1, open + 1)) : "";
  const peak = Math.max(0, ...seen);
  const most = peak > 0 ? visitors.indexOf(peak) : -1;
  const when = (i: number) => (interval === "month" ? `in ${periodLabel(periods[i]!, interval)}` : `${interval === "week" ? "the week of" : "on"} ${axisDate(periods[i]!, interval)}`);
  return (
    <div ref={box} className="relative w-full" tabIndex={periods.length ? 0 : -1} onKeyDown={keys} role="group">
      {width > 0 ? (
        <svg width={width} height={height} role="img" aria-label={label} overflow="visible" className="block select-none" {...handlers}>
          <g aria-hidden="true" className="fill-muted text-small font-medium">
            <text x={0} y={12}>{`Visitors a ${interval}`}</text>
            <text x={0} y={217}>{`New MRR a ${interval}`}</text>
          </g>
          <YAxis ticks={t1} y={y1} width={width} format={(v) => fmtNum(v, 0)} />
          <YAxis ticks={t2} y={y2} width={width} format={tick} />
          {hover ? <line x1={hover.x} x2={hover.x} y1={top1} y2={end2} className="stroke-line-strong" strokeWidth={1} aria-hidden="true" /> : null}
          <g aria-hidden="true">
            <path d={areaPath(xs, over, end1)} className="fill-visits" opacity={0.14} />
            {going ? <path d={going} className="fill-none stroke-visits" strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" /> : null}
            {open >= 0 && ys[open] != null ? <circle cx={xs[open]} cy={ys[open]!} r={3} className="fill-white stroke-visits" strokeWidth={2} /> : null}
            <path d={linePath(xs, over)} className="fill-none stroke-visits" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {/* A day with nothing tracked on either side has no line, so it gets a dot. */}
            {ys.map((y, i) => (y != null && ((ys[i - 1] ?? null) == null) && ((ys[i + 1] ?? null) == null) ? <circle key={i} cx={xs[i]} cy={y} r={4} className="fill-visits" /> : null))}
            {money.map((v, i) => (v > 0 ? <path key={i} d={barPath(xs[i]!, bar, end2, y2(v))} className="fill-brand" opacity={i === open ? 0.6 : 1} /> : null))}
            {[most, hover?.i ?? -1].map((i, k) => (ys[i] != null ? <circle key={k} cx={xs[i]} cy={ys[i]!} r={4.5} className="fill-visits stroke-white" strokeWidth={2} /> : null))}
            {most >= 0 ? <PeakLabel x={xs[most]!} y={ys[most]! - 11} width={width}>{`${fmtNum(visitors[most], 0)} ${when(most)}`}</PeakLabel> : null}
            {best >= 0 ? <PeakLabel x={xs[best]!} y={y2(money[best]!) - 7} width={width}>{`${format(money[best]!)} ${when(best)}`}</PeakLabel> : null}
          </g>
          <XAxis periods={periods} xs={xs} width={width} height={height} interval={interval} />
        </svg>
      ) : (
        <div style={{ height }} />
      )}
      {hover ? (
        <ChartTip hover={hover}>
          <TipDate period={periods[hover.i]!} interval={interval} open={hover.i === open} />
          <TipRow swatch={<Swatch className="bg-visits" />} label="Visitors" value={fmtNum(visitors[hover.i], 0)} />
          <TipRow swatch={<Swatch className="bg-brand" />} label="New MRR" value={format(money[hover.i] ?? null)} />
        </ChartTip>
      ) : null}
    </div>
  );
}
