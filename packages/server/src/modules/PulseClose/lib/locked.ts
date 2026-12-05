// PulseARR B6: the day the books are locked to, for the jobs that write journals (B2 Stripe books, B4 revenue
// recognition). A journal dated on or before it is left alone: Bigcapital refuses changes in a locked month.
import { TransactionsLockingRepository } from '@/modules/TransactionsLocking/TransactionsLockingRepository';
import { TransactionsLockingGroup } from '@/modules/TransactionsLocking/types/TransactionsLocking.types';

const asDay = (v: unknown): string | null => {
  if (!v) return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null;
};

/** The last locked day (YYYY-MM-DD), or null when nothing is locked. */
export async function lockedThrough(
  repo: TransactionsLockingRepository,
): Promise<string | null> {
  const l = await repo.getTransactionsLocking(TransactionsLockingGroup.All);
  return l?.isEnabled ? asDay(l.lockToDate) : null;
}

/** Whether a day (or a date value) is inside the locked months. */
export const isLocked = (day: unknown, lockedTo: string | null) => {
  const d = asDay(day);
  return !!lockedTo && !!d && d <= lockedTo;
};

export const lockedNote = (n: number, lockedTo: string, what: string) =>
  `${n} ${what}${n === 1 ? ' is' : 's are'} in months locked through ${lockedTo} and ${n === 1 ? 'was' : 'were'} not changed. Open the month again on the Month-end close page to book ${n === 1 ? 'it' : 'them'}.`;
