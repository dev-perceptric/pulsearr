"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { leave, messageIn, messageOut } from "@/lib/motion";
import { plainError } from "@/lib/plainError";
import { tell } from "./Dialogs";

// Undo after delete (docs/brand.md section 12, Notices: one short line at the bottom left with an action): the rows hide at once and the delete runs 10 seconds later, unless Undo is pressed.
// Lists filter out `useHidden()` ids; <UndoHost /> (mounted once) shows the toast. `notify` uses the same spot for a
// short line with one action, like "2 not saved, Retry", in place of a dialog.

type Pending = { key: number; label: string; ids: string[]; commit: () => Promise<unknown>; after?: () => void; timer: ReturnType<typeof setTimeout> };

const WAIT = 10_000;
let pending: Pending[] = [];
let hidden: ReadonlySet<string> = new Set();
let next = 1;
const listeners = new Set<() => void>();
const emit = () => {
  hidden = new Set(pending.flatMap((p) => p.ids));
  for (const l of listeners) l();
};

async function run(p: Pending) {
  clearTimeout(p.timer);
  try {
    await p.commit();
  } catch (e) {
    void tell("Couldn't delete", plainError(e));
  }
  pending = pending.filter((x) => x.key !== p.key);
  emit();
  p.after?.();
}

/** Hide these ids now and delete them in 10 seconds. `after` runs once the delete is done (a reload). */
export function deleteLater(label: string, ids: string[], commit: () => Promise<unknown>, after?: () => void) {
  const key = next++;
  const p: Pending = { key, label, ids, commit, after, timer: setTimeout(() => void run(p), WAIT) };
  pending = [...pending, p];
  emit();
}

/** Bring back the last delete. */
export function undoLast() {
  const p = pending.at(-1);
  if (!p) return;
  clearTimeout(p.timer);
  pending = pending.slice(0, -1);
  emit();
}

type Notice = { key: number; label: string; action?: { label: string; run: () => void } };
let notice: Notice | null = null;
let noticeTimer: ReturnType<typeof setTimeout> | null = null;

/** One short line at the bottom of the screen for 8 seconds, with an optional action. */
export function notify(text: string, action?: { label: string; run: () => void }) {
  // A technical message never shows as it is: one plain line instead.
  const label = plainError(text, action ? "Couldn't finish that. Try again." : "Something went wrong. Try again.");
  if (noticeTimer) clearTimeout(noticeTimer);
  const key = next++;
  notice = { key, label, action };
  noticeTimer = setTimeout(() => {
    if (notice?.key === key) notice = null;
    emit();
  }, 8_000);
  emit();
}

function closeNotice() {
  if (noticeTimer) clearTimeout(noticeTimer);
  notice = null;
  emit();
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
const EMPTY: ReadonlySet<string> = new Set();

/** Ids waiting to be deleted, to leave out of lists. */
export const useHidden = () => useSyncExternalStore(subscribe, () => hidden, () => EMPTY);

export function UndoHost() {
  useSyncExternalStore(subscribe, () => hidden, () => EMPTY);
  const last = pending.at(-1);
  useEffect(() => {
    // Leaving the page runs every waiting delete now.
    const flush = () => pending.forEach((p) => void run(p));
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, []);
  useEffect(() => {
    if (!last) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !(e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable=true]"))) {
        e.preventDefault();
        undoLast();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);
  const shown = last ? { key: last.key, label: last.label, action: { label: "Undo", run: undoLast } } : notice;
  if (!shown) return null;
  const { action } = shown;
  return (
    <Message
      key={shown.key}
      label={shown.label}
      action={action && { label: action.label, run: () => (last ? null : closeNotice(), action.run()) }}
    />
  );
}

/** It comes up from the bottom, and goes back the same way. */
function Message({ label, action }: { label: string; action?: { label: string; run: () => void } }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    void messageIn(el);
    return () => leave(el, messageOut);
  }, []);
  return (
    <div ref={box} role="status" className="on-dark fixed bottom-24 left-5 md:bottom-5 z-[95] flex max-w-[calc(100vw-40px)] items-center gap-4 rounded-md bg-navy-deep py-2 pr-2 pl-4 text-body text-white shadow-pop">
      <span className="min-w-0 wrap-break-word">{label}</span>
      {action ? (
        <button type="button" onClick={action.run} className="btn min-h-7 shrink-0 rounded-md px-3 text-body font-medium text-sky hover:bg-slate max-md:min-h-11">
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
