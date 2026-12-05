// PulseARR B6: months and days as text ("YYYY-MM", "YYYY-MM-DD").

export const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export const isMonth = (m: unknown): m is string =>
  typeof m === 'string' && MONTH.test(m);

export function lastDay(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${month}-${String(d).padStart(2, '0')}`;
}

export const firstDay = (month: string) => `${month}-01`;

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}

export function nextDay(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * The days a close covers: from the day after the books were last locked (when that is before the month) or the first
 * day of the month, to the last day of the month.
 */
export function closePeriod(month: string, lockedTo: string | null) {
  const end = lastDay(month);
  const first = firstDay(month);
  const start = lockedTo && lockedTo < first ? nextDay(lockedTo) : first;
  return { start, end };
}

/** Months from `from` to `to`, newest first. */
export function monthsBack(to: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addMonths(to, -i));
}
