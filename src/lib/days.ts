// Lists of what happened, sorted into days as the reader's own clock counts them (the feed, a visitor's journey).

import { fmtDate } from "./format.ts";

const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** "Today", "Yesterday", or "Mon, Dec 21, 2026". */
export function dayTitle(at: string, now: Date = new Date()): string {
  const day = start(new Date(at));
  // Rounded, because a day is 23 or 25 hours long when the clocks change.
  const ago = Math.round((start(now).getTime() - day.getTime()) / 86_400_000);
  return ago === 0 ? "Today" : ago === 1 ? "Yesterday" : fmtDate(day, { weekday: "short" });
}

/** The same items in the same order, in one group for each day in a row. */
export function byDay<T extends { at: string }>(items: T[], now: Date = new Date()): { title: string; items: T[] }[] {
  const out: { title: string; items: T[] }[] = [];
  for (const item of items) {
    const title = dayTitle(item.at, now);
    const last = out.at(-1);
    if (last?.title === title) last.items.push(item);
    else out.push({ title, items: [item] });
  }
  return out;
}
