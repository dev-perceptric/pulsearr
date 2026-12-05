// PulseARR B3: the SaaS metrics charts, drawn as plain SVG (the webapp has no chart library).
// One y-axis per chart, thin marks, rounded data ends, a hover tooltip on every chart, and a table view on the page.
import React, { useLayoutEffect, useRef, useState } from 'react';
import { money, moneyShort, niceDay, niceMonth, niceMonthYear } from './format';
import styles from './PulseMetrics.module.scss';
import type { PulseMetricsMonth } from '@/hooks/query/pulse-metrics';

const HEIGHT = 220;
const M = { top: 12, right: 12, bottom: 28, left: 60 };

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Round axis steps: 1, 2 or 5 times a power of ten. */
function niceStep(span: number, target = 4) {
  if (span <= 0) return 1;
  const raw = span / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

function ticks(min: number, max: number) {
  const step = niceStep(max - min || Math.abs(max) || 1);
  const lo = Math.floor(min / step) * step;
  const hi = Math.max(Math.ceil(max / step) * step, lo + step);
  const out: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(v);
  return out;
}

/** A bar from the baseline to `y`, with its far end rounded. */
function barPath(x: number, w: number, base: number, y: number, r = 4) {
  const h = Math.abs(base - y);
  if (h < 0.5) return '';
  const rr = Math.min(r, h, w / 2);
  if (y < base)
    return `M${x},${base}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${base}Z`;
  return `M${x},${base}V${y - rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y - rr}V${base}Z`;
}

function Tooltip({
  x,
  width,
  children,
}: {
  x: number;
  width: number;
  children: React.ReactNode;
}) {
  const left = Math.max(4, Math.min(x + 12, width - 212));
  return (
    <div className={styles.tooltip} style={{ left, top: M.top }}>
      {children}
    </div>
  );
}

function YAxis({
  values,
  y,
  width,
  currency,
}: {
  values: number[];
  y: (v: number) => number;
  width: number;
  currency: string;
}) {
  return (
    <g>
      {values.map((v) => (
        <g key={v}>
          <line
            className={v === 0 ? styles.baseline : styles.grid}
            x1={M.left}
            x2={width - M.right}
            y1={y(v)}
            y2={y(v)}
          />
          <text
            className={styles.axisText}
            x={M.left - 8}
            y={y(v)}
            dy="0.32em"
            textAnchor="end"
          >
            {moneyShort(v, currency)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** MRR at the end of each month: one line, with a crosshair and tooltip. */
export function MrrChart({
  series,
  currency,
}: {
  series: PulseMetricsMonth[];
  currency: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = series.length;
  const max = Math.max(0, ...series.map((s) => s.mrr));
  const yt = ticks(0, max);
  const top = yt[yt.length - 1];
  const plotW = Math.max(0, width - M.left - M.right);
  const x = (i: number) =>
    M.left + (n <= 1 ? plotW / 2 : (i * plotW) / (n - 1));
  const y = (v: number) =>
    M.top + (HEIGHT - M.top - M.bottom) * (1 - v / (top || 1));
  const line = series
    .map((s, i) => `${i ? 'L' : 'M'}${x(i)},${y(s.mrr)}`)
    .join('');
  const area = n ? `${line}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z` : '';
  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left;
    const i = n <= 1 ? 0 : Math.round((px / box.width) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const h = hover == null ? null : series[hover];
  return (
    <div ref={ref} className={styles.chart}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label="MRR at the end of each month"
        >
          <YAxis values={yt} y={y} width={width} currency={currency} />
          <path className={styles.mrrArea} d={area} />
          <path className={styles.mrrLine} d={line} />
          {series.map((s, i) =>
            n > 8 && i % 2 !== (n - 1) % 2 ? null : (
              <text
                key={s.period}
                className={styles.axisText}
                x={x(i)}
                y={HEIGHT - 8}
                textAnchor="middle"
              >
                {niceMonth(s.period)}
              </text>
            ),
          )}
          {h && hover != null && (
            <g>
              <line
                className={styles.crosshair}
                x1={x(hover)}
                x2={x(hover)}
                y1={M.top}
                y2={y(0)}
              />
              <circle
                className={styles.mrrDot}
                cx={x(hover)}
                cy={y(h.mrr)}
                r={5}
              />
            </g>
          )}
          <rect
            x={M.left}
            y={M.top}
            width={plotW}
            height={HEIGHT - M.top - M.bottom}
            fill="transparent"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
          />
        </svg>
      )}
      {h && hover != null && (
        <Tooltip x={x(hover)} width={width}>
          <div className={styles.tooltipTitle}>
            End of {niceMonthYear(h.period)}
          </div>
          <div className={styles.tooltipRow}>
            <span>MRR</span>
            <b>{money(h.mrr, currency)}</b>
          </div>
          {h.activeCustomers != null && (
            <div className={styles.tooltipRow}>
              <span>Paying customers</span>
              <b>{h.activeCustomers}</b>
            </div>
          )}
        </Tooltip>
      )}
    </div>
  );
}

const gained = (s: PulseMetricsMonth) =>
  s.newMrr + s.expansionMrr + s.reactivationMrr;
const lost = (s: PulseMetricsMonth) => s.contractionMrr + s.churnedMrr;

/** MRR gained (up) and lost (down) each month. */
export function MovementsChart({
  series,
  currency,
}: {
  series: PulseMetricsMonth[];
  currency: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = series.length;
  const hi = Math.max(0, ...series.map(gained));
  const lo = Math.min(0, ...series.map((s) => -lost(s)));
  const yt = ticks(lo, hi);
  const [bottom, top] = [yt[0], yt[yt.length - 1]];
  const plotW = Math.max(0, width - M.left - M.right);
  const slot = n ? plotW / n : 0;
  const barW = Math.max(2, Math.min(28, slot * 0.6));
  const x = (i: number) => M.left + slot * i + (slot - barW) / 2;
  const y = (v: number) =>
    M.top + ((HEIGHT - M.top - M.bottom) * (top - v)) / (top - bottom || 1);
  const h = hover == null ? null : series[hover];
  return (
    <div ref={ref} className={styles.chart}>
      <div className={styles.legend}>
        <span>
          <i className={styles.swatchGain} /> MRR gained
        </span>
        <span>
          <i className={styles.swatchLoss} /> MRR lost
        </span>
      </div>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label="MRR gained and lost each month"
        >
          <YAxis values={yt} y={y} width={width} currency={currency} />
          {series.map((s, i) => (
            <g key={s.period}>
              <path
                className={styles.barGain}
                d={barPath(x(i), barW, y(0) - 1, y(gained(s)))}
              />
              <path
                className={styles.barLoss}
                d={barPath(x(i), barW, y(0) + 1, y(-lost(s)))}
              />
              {(n <= 8 || i % 2 === (n - 1) % 2) && (
                <text
                  className={styles.axisText}
                  x={x(i) + barW / 2}
                  y={HEIGHT - 8}
                  textAnchor="middle"
                >
                  {niceMonth(s.period)}
                </text>
              )}
              <rect
                x={M.left + slot * i}
                y={M.top}
                width={slot}
                height={HEIGHT - M.top - M.bottom}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
            </g>
          ))}
        </svg>
      )}
      {h && hover != null && (
        <Tooltip x={x(hover) + barW} width={width}>
          <div className={styles.tooltipTitle}>{niceMonthYear(h.period)}</div>
          {(
            [
              ['New', h.newMrr],
              ['Expansion', h.expansionMrr],
              ['Reactivation', h.reactivationMrr],
              ['Contraction', -h.contractionMrr],
              ['Churn', -h.churnedMrr],
            ] as const
          ).map(([label, v]) => (
            <div key={label} className={styles.tooltipRow}>
              <span>{label}</span>
              <b>{money(v, currency)}</b>
            </div>
          ))}
          <div className={styles.tooltipRow}>
            <span>Net new MRR</span>
            <b>{money(gained(h) - lost(h), currency)}</b>
          </div>
        </Tooltip>
      )}
    </div>
  );
}

const DAY_MS = 86_400_000;
const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** One customer's MRR over time, as steps. */
export function CustomerMrrChart({
  history,
  currency,
  today,
}: {
  history: { from: string; to: string | null; mrr: number }[];
  currency: string;
  today: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  if (!history.length) return null;
  const start = toMs(history[0].from);
  const end = Math.max(toMs(today), start + DAY_MS * 30);
  const segs = history.map((s) => ({
    ...s,
    a: toMs(s.from),
    b: s.to ? toMs(s.to) + DAY_MS : end,
  }));
  const yt = ticks(0, Math.max(0, ...segs.map((s) => s.mrr)));
  const top = yt[yt.length - 1];
  const plotW = Math.max(0, width - M.left - M.right);
  const x = (t: number) => M.left + ((t - start) / (end - start)) * plotW;
  const y = (v: number) =>
    M.top + (HEIGHT - M.top - M.bottom) * (1 - v / (top || 1));
  let d = '';
  segs.forEach((s, i) => {
    d += `${i ? 'L' : 'M'}${x(s.a)},${y(s.mrr)}H${x(Math.min(s.b, end))}`;
  });
  const axis = [start, (start + end) / 2, end];
  const h = hover == null ? null : segs[hover];
  const onMove = (e: React.MouseEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const t = start + ((e.clientX - box.left) / box.width) * (end - start);
    const i = segs.findIndex((s) => t >= s.a && t < s.b);
    setHover(i < 0 ? segs.length - 1 : i);
  };
  return (
    <div ref={ref} className={styles.chart}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label="This customer's MRR over time"
        >
          <YAxis values={yt} y={y} width={width} currency={currency} />
          <path className={styles.mrrLine} d={d} />
          {axis.map((t, i) => (
            <text
              key={t}
              className={styles.axisText}
              x={x(t)}
              y={HEIGHT - 8}
              textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
            >
              {niceDay(new Date(t).toISOString().slice(0, 10))}
            </text>
          ))}
          {h && (
            <line
              className={styles.highlight}
              x1={x(h.a)}
              x2={x(Math.min(h.b, end))}
              y1={y(h.mrr)}
              y2={y(h.mrr)}
            />
          )}
          <rect
            x={M.left}
            y={M.top}
            width={plotW}
            height={HEIGHT - M.top - M.bottom}
            fill="transparent"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
          />
        </svg>
      )}
      {h && (
        <Tooltip x={x((h.a + Math.min(h.b, end)) / 2)} width={width}>
          <div className={styles.tooltipTitle}>
            {niceDay(h.from)} to {h.to ? niceDay(h.to) : 'today'}
          </div>
          <div className={styles.tooltipRow}>
            <span>MRR</span>
            <b>{money(h.mrr, currency)}</b>
          </div>
        </Tooltip>
      )}
    </div>
  );
}
