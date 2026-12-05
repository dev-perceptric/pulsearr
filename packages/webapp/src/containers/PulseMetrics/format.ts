// PulseARR B3: number formats and date windows for the SaaS metrics screens.

const moneyFormats = new Map<string, Intl.NumberFormat>();

/** $12,340 (no cents from 1,000 up or for whole amounts), $17.50 otherwise. */
export function money(v: number | null | undefined, currency: string): string {
  if (v == null) return '–';
  if (Object.is(v, -0)) v = 0;
  const code = (currency || 'usd').toUpperCase();
  const whole = Math.abs(v) >= 1000 || Number.isInteger(v);
  const key = `${code}:${whole}`;
  let f = moneyFormats.get(key);
  if (!f) {
    try {
      f = new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: code,
        maximumFractionDigits: whole ? 0 : 2,
        minimumFractionDigits: whole ? 0 : undefined,
      });
    } catch {
      f = new Intl.NumberFormat(undefined, {
        maximumFractionDigits: whole ? 0 : 2,
      });
    }
    moneyFormats.set(key, f);
  }
  return f.format(v);
}

/** $12.3k on chart axes. */
export function moneyShort(v: number, currency: string): string {
  const code = (currency || 'usd').toUpperCase();
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(v);
  } catch {
    return String(Math.round(v));
  }
}

export const count = (v: number | null | undefined) =>
  v == null ? '–' : new Intl.NumberFormat().format(v);

/** A fraction as a percent: 0.125 → 12.5%. */
export const percent = (v: number | null | undefined, digits = 1) =>
  v == null ? '–' : `${(v * 100).toFixed(digits)}%`;

export const months = (v: number | null | undefined) =>
  v == null ? '–' : `${v.toFixed(1)} months`;

const pad = (n: number) => String(n).padStart(2, '0');
export const dayText = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const shortDate = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const monthName = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  timeZone: 'UTC',
});
const monthYear = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "Mar 5, 2026" for a YYYY-MM-DD day. */
export const niceDay = (day: string | null | undefined) =>
  day ? shortDate.format(new Date(`${day}T00:00:00Z`)) : '–';
export const niceMonth = (day: string) =>
  monthName.format(new Date(`${day}T00:00:00Z`));
export const niceMonthYear = (day: string) =>
  monthYear.format(new Date(`${day}T00:00:00Z`));

export type PeriodId = '30d' | 'month' | 'last_month' | '90d' | '12m';

export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: '30d', label: 'Last 30 days' },
  { id: 'month', label: 'This month' },
  { id: 'last_month', label: 'Last month' },
  { id: '90d', label: 'Last 90 days' },
  { id: '12m', label: 'Last 12 months' },
];

/** The days a period covers, ending today (local time). */
export function periodWindow(
  id: PeriodId,
  now = new Date(),
): { from: string; to: string } {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  const back = (days: number) => dayText(new Date(y, m, d - days));
  switch (id) {
    case 'month':
      return { from: dayText(new Date(y, m, 1)), to: dayText(now) };
    case 'last_month':
      return {
        from: dayText(new Date(y, m - 1, 1)),
        to: dayText(new Date(y, m, 0)),
      };
    case '90d':
      return { from: back(89), to: dayText(now) };
    case '12m':
      return { from: back(364), to: dayText(now) };
    default:
      return { from: back(29), to: dayText(now) };
  }
}

export const KIND_LABELS: Record<string, string> = {
  new: 'New',
  expansion: 'Expansion',
  contraction: 'Contraction',
  churn: 'Churn',
  reactivation: 'Reactivation',
};

// PulseARR B4: months as YYYY-MM.
const monthShort = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  year: '2-digit',
  timeZone: 'UTC',
});

/** "Jan 26" for a YYYY-MM month. */
export const shortMonth = (month: string) =>
  monthShort.format(new Date(`${month}-01T00:00:00Z`));

/** "January 2026" for a YYYY-MM month. */
export const longMonth = (month: string) => niceMonthYear(`${month}-01`);

export const monthText = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** The month `n` months after a YYYY-MM month. */
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number);
  return monthText(new Date(y, m - 1 + n, 1));
};
