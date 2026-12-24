"use client";

import { readStream } from "@/lib/streamed";
import { plainError } from "@/lib/plainError";
import { fmtAgo, fmtDateTime } from "@/lib/format";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type SetStateAction } from "react";
import { Check, ChevronLeft, Copy, SearchIcon, UserIcon, Warning } from "./Icons";
import { Scene, type SceneKind } from "./Otto";
import { HoverTip, Tip, useTip } from "./Floating";
import { Loader } from "./Loader";
import { asked, remember, screenGen, seenData } from "./screenCache";

export { clearScreens, prefetch } from "./screenCache";

// PulseARR's shared parts (docs/brand.md, "The app's look"). Cards with a thin line (.card), 6px buttons,
// inputs and menus, 4px tags, Inter for everything, pulse blue for the one primary action.
// Screens use these and never a local copy.

/** Goes up each time a kept page is shown again, so its data refreshes while what you typed stays. */
export const PageShown = createContext(0);

/**
 * A screen's tabs with their own address: `/settings/team`. Back, refresh and shared links open the same tab.
 * `base` is the screen's own path without a tab (null keeps the tab in the screen only, as in a side panel). The
 * first tab has no segment. A kept page that's shown again reads its tab from the address.
 */
export function useAddressTab<T extends string>(base: string | null, tabs: readonly T[], first: T): [T, (t: T) => void] {
  const read = (): T => {
    if (!base || typeof window === "undefined") return first;
    const path = window.location.pathname;
    const seg = path.startsWith(`${base}/`) ? path.slice(base.length + 1).split("/")[0] : "";
    return (tabs as readonly string[]).includes(seg) ? (seg as T) : first;
  };
  const [tab, setTab] = useState<T>(read);
  const shown = useContext(PageShown);
  const [seen, setSeen] = useState(shown);
  if (shown !== seen) {
    setSeen(shown);
    if (base && window.location.pathname.startsWith(base)) setTab(read());
  }
  const latest = useRef(read);
  useEffect(() => {
    latest.current = read;
  });
  useEffect(() => {
    if (!base) return;
    const back = () => window.location.pathname.startsWith(base) && setTab(latest.current());
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [base]);
  const pick = (t: T) => {
    setTab(t);
    if (base && t !== tab) window.history.pushState(null, "", `${base}${t === first ? "" : `/${t}`}${window.location.search}`);
  };
  return [tab, pick];
}

/** True when a part sits on an opened page that isn't showing (kept loaded but inert), so window-wide keys skip it. */
export const offPage = (el: Element | null) => !el || Boolean(el.closest("[inert]"));

/** What the signed-in shell knows, for parts deep in a page that need it without passing props down. */
export type AppInfo = {
  workspace: { id: string; name: string } | null;
  user: { id: string; email: string | null } | null;
  role: "owner" | "admin" | "member" | null;
  navigate: (path: string) => void;
};
export const AppCtx = createContext<AppInfo | null>(null);
export const useApp = () => useContext(AppCtx);

/** Tell every loaded page that data changed, so lists and records reload. */
export const CHANGED = "pulsearr:changed";
export const announceChange = () => window.dispatchEvent(new Event(CHANGED));

/**
 * Load data once, and again when `reload` is called, `key` changes or its page is shown again.
 * With `cacheAs` (a key unique across the app, carrying the workspace and record ids), the screen shows its last copy
 * at once and swaps in the fresh one when it lands. A different `cacheAs` never shows another one's data: it shows its
 * own last copy, or nothing while loading.
 */
export function useLoad<T>(fn: () => Promise<T>, key: string, cacheAs?: string) {
  const shown = useContext(PageShown);
  const [state, setState] = useState<{ key: string | undefined; data: T | null }>(() => ({ key: cacheAs, data: cacheAs ? (seenData<T>(cacheAs) ?? null) : null }));
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const latest = useRef(fn);
  useEffect(() => {
    latest.current = fn;
  });
  // A screen left before its answer came still keeps the answer for next time.
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);
  useEffect(() => {
    let live = true;
    const from = screenGen();
    // A prefetch already on its way is used instead of asking twice.
    const pending = cacheAs && tick === 0 ? asked(cacheAs) : undefined;
    const load = pending ? pending.then(() => seenData<T>(cacheAs!) ?? latest.current()) : latest.current();
    load
      .then((d) => {
        if (cacheAs && (live || gone.current)) remember(cacheAs, d, from);
        if (!live) return;
        setState({ key: cacheAs, data: d });
        setError("");
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, [key, cacheAs, tick, shown]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    window.addEventListener(CHANGED, reload);
    return () => window.removeEventListener(CHANGED, reload);
  }, [reload]);
  const data = state.key === cacheAs ? state.data : cacheAs ? (seenData<T>(cacheAs) ?? null) : state.data;
  const set = useCallback(
    (v: SetStateAction<T | null>) =>
      setState((s) => {
        const cur = s.key === cacheAs ? s.data : cacheAs ? (seenData<T>(cacheAs) ?? null) : s.data;
        const d = typeof v === "function" ? (v as (p: T | null) => T | null)(cur) : v;
        if (cacheAs && d != null) remember(cacheAs, d);
        return { key: cacheAs, data: d };
      }),
    [cacheAs],
  );
  return { data, error: !cacheAs || state.key === cacheAs || !data ? error : "", reload, set };
}

/** useLoad that always keeps the last copy; `key` must be unique across the app. */
export function useCached<T>(fn: () => Promise<T>, key: string) {
  return useLoad(fn, key, key);
}

/**
 * What to show while the next answer is on its way: the last one, so a screen never blinks empty when a date or a filter
 * changes. The second value is true while it's the old one, which then goes under `.stale`. `same` names what may stand
 * in for what (a workspace, a list): another one's data never shows.
 */
export function useHeld<T>(data: T | null, same: string): [T | null, boolean] {
  const [held, setHeld] = useState<{ same: string; data: T } | null>(null);
  if (data != null && (held?.data !== data || held.same !== same)) setHeld({ same, data });
  if (data != null) return [data, false];
  return held?.same === same ? [held.data, true] : [null, false];
}

// The signed-in person's access token, from whatever owns the session (the sign-in code calls setTokenSource once).
let tokenSource: () => Promise<string | null> = async () => null;

/** Where postJson and postStream get the bearer token. */
export function setTokenSource(fn: () => Promise<string | null>) {
  tokenSource = fn;
}

/** The current access token, or null when signed out. */
export const getToken = () => tokenSource();

async function headers(): Promise<Record<string, string>> {
  const token = await tokenSource().catch(() => null);
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

/** POST to one of our API routes as the signed-in person. Errors carry the response body. */
export async function postJson<T = Record<string, unknown>>(path: string, body: object, o: { timeoutMs?: number } = {}): Promise<T> {
  const res = await fetch(path, { method: "POST", headers: await headers(), body: JSON.stringify(body), signal: o.timeoutMs ? AbortSignal.timeout(o.timeoutMs) : undefined }).catch((e: unknown) => {
    throw e instanceof Error && e.name === "TimeoutError" ? new Error("That took too long. Try again.") : e;
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? "Something went wrong."), { data, status: res.status });
  return data as T;
}

/** POST to a streamed action: `onProgress` gets each step, and the result comes back when it's done. */
export async function postStream<T = Record<string, unknown>>(path: string, body: object, onProgress?: (e: Record<string, unknown>) => void): Promise<T> {
  const res = await fetch(path, { method: "POST", headers: await headers(), body: JSON.stringify(body) });
  return readStream<T>(res, onProgress);
}

/** Throw a Supabase-style `{ data, error }` error so useLoad shows it. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** "4 min ago", "yesterday". */
export function timeAgo(iso: string | null) {
  return fmtAgo(iso);
}

/** "Tue, Mar 4, 3:05 PM". */
export function when(iso: string) {
  return fmtDateTime(iso);
}

/** A page in the app. The title and its buttons share one 36px row at the top, so the title stands in the same place on
 *  every screen; where the page sits ("Visitors /") reads before it on the same line. Then the optional tabs or toolbar, and
 *  the content. Everything lines up on one left edge and scrolls together. */
export function Page({
  title,
  icon,
  crumbs = [],
  badge,
  actions,
  tabs,
  toolbar,
  children,
}: {
  title: string;
  /** Before the title: a person's face. */
  icon?: React.ReactNode;
  /** Where this page sits, left to right. */
  crumbs?: { label: string; onClick: () => void }[];
  /** After the title: a record's status. */
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  tabs?: React.ReactNode;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={PAGE}>
      <header className={`${WIDE} mb-4 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-3 md:mb-6 md:min-h-9`}>
        <div className="flex max-w-full flex-1 flex-wrap items-center gap-x-2 gap-y-1">
          {crumbs.length ? (
            <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-x-2 max-md:basis-full">
              {crumbs.map((c) => (
                <span key={c.label} className="contents">
                  <button type="button" onClick={c.onClick} className="tap inline-flex items-center gap-1 rounded-xs text-title font-normal text-muted transition-colors duration-[var(--dur-hover)] hover:text-ink max-md:text-body">
                    <ChevronLeft size={16} className="md:hidden" />
                    {c.label}
                  </button>
                  <span className="text-title font-normal text-muted max-md:hidden" aria-hidden="true">
                    /
                  </span>
                </span>
              ))}
            </nav>
          ) : null}
          <span className="flex min-w-0 items-center gap-2">
            {icon ? <span className="flex shrink-0">{icon}</span> : null}
            <h1 aria-current="page" className="min-w-0 text-title wrap-break-word">
              {title}
            </h1>
          </span>
          {badge ? <span className="flex md:ml-1 flex-wrap items-center gap-2">{badge}</span> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      {tabs ? <div className={`${WIDE} mb-6 border-b border-line md:mb-8`}>{tabs}</div> : null}
      {toolbar ? <div className={`${WIDE} mb-4 flex flex-wrap items-center gap-3`}>{toolbar}</div> : null}
      {children}
    </div>
  );
}

/** A card's header: its title, 48px tall, with room for more on the right. */
export function CardHead({ id, title, children }: { id?: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-4 py-2 md:px-5">
      <h2 id={id} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 text-body wrap-anywhere">
        {title}
      </h2>
      {children}
    </div>
  );
}

/** A screen's key numbers in one white row, standing on the chart or list they sum up (docs/brand.md, "The number
 *  strip"). It goes at the top of a card. */
export function Strip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <ul className="grid grid-cols-2 gap-px border-b border-line bg-line last:border-b-0 lg:grid-cols-4" aria-label={label}>
      {children}
    </ul>
  );
}

/** One key number: its name, the number and how it changed. What it's compared with shows on hover. With `onPick` it
 *  chooses what the chart under the strip draws, and the picked one has a blue line under it. */
export function StripNumber({ label, value, swatch, change, tone, versus, picked, onPick }: { label: string; value: React.ReactNode; swatch?: React.ReactNode; change?: string; tone?: "green" | "red"; versus?: string; picked?: boolean; onPick?: () => void }) {
  // Two numbers stand side by side on a phone, so a long one steps down a size there before it would break in two.
  const n = typeof value === "string" ? value.length : 0;
  const fit = n > 9 ? "max-sm:text-title" : n > 6 ? "max-[374px]:text-title" : "";
  const body = (
    <>
      <span className="flex items-center gap-2 text-body text-muted">
        {swatch}
        <span className="min-w-0 wrap-break-word">{label}</span>
      </span>
      <span className="mt-1 flex items-baseline gap-x-2 tabular-nums max-sm:flex-col sm:flex-wrap">
        <span className={`text-big wrap-anywhere text-ink ${fit}`}>{value}</span>
        {change && change !== "—" && change !== value ? (
          <span tabIndex={onPick ? undefined : 0} className={`rounded-xs text-body font-medium ${tone === "green" ? "text-success" : tone === "red" ? "text-danger" : "text-muted"}`}>
            {change}
            {versus ? <span className="sr-only"> {versus}</span> : null}
            {versus ? <HoverTip text={versus} placement="bottom" /> : null}
          </span>
        ) : null}
      </span>
    </>
  );
  return (
    <li className="flex min-w-0 bg-panel">
      {onPick ? (
        <button type="button" aria-pressed={picked} onClick={onPick} className="pick flex min-w-0 flex-1 flex-col px-4 py-4 text-left hover:bg-paper active:bg-hover md:px-5">
          {body}
        </button>
      ) : (
        <div className="min-w-0 flex-1 px-4 py-4 md:px-5">{body}</div>
      )}
    </li>
  );
}

/** A card's strip and chart before the numbers land, `rows` of four and then the chart's own height. */
export function StripSkeleton({ rows = 1, height }: { rows?: number; height: number }) {
  return (
    <div className="card">
      <div className="grid grid-cols-2 gap-px border-b border-line bg-line lg:grid-cols-4">
        {Array.from({ length: rows * 4 }, (_, i) => (
          <div key={i} className="flex h-24 flex-col justify-center gap-3 bg-panel px-4 md:px-5">
            <span className="bone h-3 w-20" />
            <span className="bone h-6 w-28" />
          </div>
        ))}
      </div>
      <div className="px-4 py-5 md:px-5">
        <span className="bone block w-full" style={{ height }} />
      </div>
    </div>
  );
}

/** Nothing to show yet: Otto doing something in the middle, a short bold title, one line and the button that makes the
 *  first one. `compact` is for a section inside a page instead of the whole page. */
export function Empty({ title, children, scene, action, compact = false }: { title: string; children?: React.ReactNode; scene: SceneKind; action?: React.ReactNode; compact?: boolean }) {
  return (
    <section className={`rise flex flex-col items-center justify-center px-6 text-center ${compact ? "py-8" : "min-h-[calc(100dvh-180px)] py-8"}`}>
      <Scene kind={scene} size={compact ? 210 : 320} />
      <h2 className="mt-4 max-w-full text-title wrap-break-word">{title}</h2>
      {children ? <div className="mt-2 max-w-sm text-body text-balance wrap-break-word text-muted">{children}</div> : null}
      {action ? <div className="mt-6 flex flex-wrap items-center justify-center gap-2">{action}</div> : null}
    </section>
  );
}

/** One short error line. A technical message (a database error, a code, a missing setup step) never shows as it is. */
export function ErrorNote({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="flex items-start gap-2 rounded-md bg-danger-soft px-4 py-3 text-body text-ink">
      <Warning size={16} className="mt-[2px] shrink-0 text-danger" />
      <span className="min-w-0 wrap-break-word">{plainError(message)}</span>
    </p>
  ) : null;
}

/** One short line that something worked. */
export function Notice({ message }: { message: string }) {
  return message ? (
    <p role="status" className="rounded-md bg-success-soft px-4 py-3 text-body wrap-break-word text-ink">
      {message}
    </p>
  ) : null;
}

/** The skeleton while a list loads: a card of 48px rows, so nothing jumps when the data lands. `page` is for before
 *  there's a page at all, with its title in the usual place. Hover-gray blocks, no motion. */
export function Loading({ page = false }: { page?: boolean } = {}) {
  const rows = (
    <div className={`${WIDE} card`} role="status" aria-label="Loading">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex h-12 items-center gap-3 border-b border-line px-4 last:border-b-0 md:px-5" style={{ opacity: 1 - i * 0.1 }}>
          <span className="bone tile-round size-6 shrink-0" />
          <span className="bone h-3" style={{ width: `${24 + ((i * 7) % 18)}%` }} />
          <span className="bone ml-auto h-3 w-[12%]" />
          <span className="bone h-3 w-[8%]" />
        </div>
      ))}
    </div>
  );
  if (!page) return rows;
  return (
    <div className={PAGE}>
      <div className={`${WIDE} mb-4 flex h-11 items-center md:mb-6 md:h-9`}>
        <span className="bone h-5 w-32" />
      </div>
      {rows}
    </div>
  );
}

export type ButtonVariant = "primary" | "secondary" | "soft" | "plain" | "danger";

const BUTTON_LOOK: Record<ButtonVariant, string> = {
  primary: "btn border-transparent bg-brand text-white hover:bg-brand-hover",
  secondary: "btn border-line-strong bg-panel text-ink hover:bg-paper",
  soft: "btn border-transparent bg-brand-soft text-brand hover:bg-hover",
  plain: "btn border-transparent bg-transparent text-ink hover:bg-hover",
  danger: "btn border-line-strong bg-panel text-danger hover:bg-danger-soft",
};

/** Everything people press or type in is 36px tall, and 44px on a phone, where a finger does it. */
export const CONTROL = "min-h-9 max-md:min-h-11";

/**
 * A button with 6px corners. Primary is pulse blue, the one main action on a screen; secondary is white with a thin
 * line; soft is ice for picked or in-place actions; danger is for delete and disconnect, always with askConfirm. While
 * it's `busy` it can't be pressed and shows the loader. A Modal's Enter finds its primary by `data-variant`.
 */
export function Button({ variant = "primary", className = "", busy, disabled, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; busy?: boolean }) {
  return (
    <button {...props} disabled={disabled || busy} aria-busy={busy || undefined} data-variant={variant} className={`${buttonClass(variant)} ${busy === undefined ? "" : "relative aria-busy:disabled:opacity-100"} ${className}`}>
      {busy === undefined ? (
        children
      ) : (
        // The dots stand where the words were, so the button keeps its size.
        <>
          <span className={`inline-flex items-center justify-center gap-2 transition-opacity duration-[var(--dur-hover)] ${busy ? "opacity-0" : ""}`}>{children}</span>
          {busy ? (
            <span className="absolute inset-0 flex items-center justify-center">
              <Loader size={4} className={variant === "primary" ? "text-white" : "text-brand"} />
            </span>
          ) : null}
        </>
      )}
    </button>
  );
}

/** The button look, for a link that acts as a button (`<Link className={buttonClass("secondary")}>`). */
export const buttonClass = (variant: ButtonVariant = "primary") =>
  `inline-flex items-center justify-center gap-2 rounded-md border px-3 py-1 text-center text-body font-medium disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0 ${CONTROL} ${BUTTON_LOOK[variant]}`;

/** The button look for a Select that picks what a page shows (dates, a website). */
export const pickerClass = `btn rounded-md border border-line-strong bg-panel px-3 text-body font-medium text-ink hover:bg-paper ${CONTROL}`;

/** Tag tones: soft fill and deep text. Brand is the neutral tag (ice and pulse blue); the rest mean status only. */
export type Tone = "gray" | "brand" | "green" | "amber" | "red";
const TONES: Record<Tone, { bg: string; dot: string }> = {
  gray: { bg: "bg-hover text-ink", dot: "bg-muted" },
  brand: { bg: "bg-brand-soft text-brand", dot: "bg-brand" },
  green: { bg: "bg-success-soft text-success", dot: "bg-success" },
  amber: { bg: "bg-warning-soft text-warning", dot: "bg-warning" },
  red: { bg: "bg-danger-soft text-danger", dot: "bg-danger" },
};

/** A state: a 20px tag with 4px corners. Gray for what someone or something is; a color only for something to look at. */
export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: Tone }) {
  return <span className={`inline-flex min-h-5 max-w-full items-center gap-1 rounded-xs px-2 text-small font-medium wrap-anywhere ${TONES[tone].bg}`}>{children}</span>;
}

/** The 8px status dot. */
export function Dot({ tone }: { tone: Tone }) {
  return <span className={`inline-block size-2 shrink-0 rounded-full ${TONES[tone].dot}`} />;
}

const initialsOf = (label: string) =>
  label
    .replace(/@.*/, "")
    .split(/[\s._\-–—]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

/** An email that breaks after its "@" when it needs two lines, before it breaks anywhere else. */
export function Email({ children }: { children: string }) {
  const at = children.lastIndexOf("@") + 1;
  return (
    <>
      {children.slice(0, at)}
      <wbr />
      {children.slice(at)}
    </>
  );
}

/** Round with initials for people, or `square` with one letter for a source without a logo. */
export function Avatar({ label, size = 24, square = false }: { label: string; size?: number; square?: boolean }) {
  const letter = square ? (/[\p{L}\p{N}]/u.exec(label)?.[0]?.toUpperCase() ?? (label === "?" ? "?" : "/")) : initialsOf(label);
  return (
    <span className={`inline-flex shrink-0 items-center justify-center font-medium ${square ? "tile-square" : "tile-round"} ${square ? "border border-line-strong bg-panel text-muted" : label === "?" ? "bg-hover text-muted" : "bg-hover text-ink"} text-small`} style={{ width: size, height: size }} aria-hidden="true">
      {label === "?" && !square ? <UserIcon size={Math.round(size * 0.5)} /> : letter}
    </span>
  );
}

export function Search({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className={`flex w-full items-center gap-2 rounded-md lg:w-64 ${CONTROL} border border-line-strong bg-panel px-3 text-muted transition-[border-color,box-shadow] duration-[var(--dur-hover)] focus-within:border-brand focus-within:shadow-focus`}>
      <SearchIcon size={16} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-muted" />
    </label>
  );
}

/** A page's tabs: words in muted, the picked one in ink with a blue line under it. Each tab is its own address. */
export function TabNav<T extends string>({ value, tabs, onChange, label }: { value: T | null; tabs: { value: T; label: string; icon?: React.ReactNode }[]; onChange: (v: T) => void; label: string }) {
  const nav = useRef<HTMLElement>(null);
  // One blue line that slides to the picked tab. Until it's measured, the tab draws its own.
  const [bar, setBar] = useState<{ x: number; y: number; w: number } | null>(null);
  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const measure = () => {
      const on = el.querySelector<HTMLElement>('[aria-current="page"]');
      setBar(on ? { x: on.offsetLeft, y: on.offsetTop + on.offsetHeight - 1, w: on.offsetWidth } : null);
    };
    // Speaks once when it starts, then whenever a tab changes size or the row wraps.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const b of el.querySelectorAll("button")) ro.observe(b);
    return () => ro.disconnect();
  }, [value, tabs.length]);
  return (
    <nav ref={nav} className={`relative flex flex-wrap gap-x-4 md:gap-x-6 ${bar ? "one-line" : ""}`} aria-label={label}>
      {bar ? <span aria-hidden="true" className="tab-line" style={{ transform: `translate(${bar.x}px, ${bar.y}px) scaleX(${bar.w})` }} /> : null}
      {tabs.map((t) => (
        <button key={t.value} type="button" aria-current={value === t.value ? "page" : undefined} onClick={() => onChange(t.value)} className={`pick text-body font-medium ${CONTROL} ${t.icon ? "draw-hover inline-flex items-center gap-2" : ""}`}>
          {t.icon}
          {t.label}
        </button>
      ))}
    </nav>
  );
}

/** A row of choices where one is picked (chart views and filters, never page tabs), the picked one on ice. */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  // The picked look covers the whole row and shows only over the picked choice, so its color slides with it.
  useLayoutEffect(() => {
    const [el, over] = [box.current, top.current];
    if (!el || !over) return;
    const measure = () => {
      const on = el.querySelector<HTMLElement>('[aria-pressed="true"]');
      const [x, y, w, h] = on ? [on.offsetLeft, on.offsetTop, on.offsetWidth, on.offsetHeight] : [0, 0, 0, 0];
      over.style.clipPath = `inset(${y}px ${over.offsetWidth - x - w}px ${over.offsetHeight - y - h}px ${x}px round 4px)`;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value, options.length]);
  const row = "flex max-w-full flex-wrap gap-1 p-[3px]";
  const item = "flex min-h-7 items-center rounded-xs px-2 text-body font-medium max-md:min-h-9 sm:px-3";
  return (
    <div ref={box} role="group" aria-label={label} className={`relative inline-flex ${row} rounded-md border border-line-strong bg-panel`}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={value === o.value} className={`${item} text-muted transition-colors duration-[var(--dur-hover)] hover:text-ink`}>
          {o.label}
        </button>
      ))}
      <div ref={top} aria-hidden="true" className={`segment-top pointer-events-none absolute inset-0 bg-brand-soft ${row}`}>
        {options.map((o) => (
          <span key={o.value} className={`${item} text-brand`}>
            {o.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Stays at the top of the page while the rows under it scroll. Sticking starts inside the page's own padding, so this
 *  takes that padding back. */
export const STICKY = "sticky -top-4 z-10 md:-top-6";

/** A table whose header can stay in place. */
export const TABLE = "w-full border-separate border-spacing-0";

/** A table header cell: 40px tall, a small label in muted, a line below. */
export function Th({ children, className = "", ...rest }: React.ThHTMLAttributes<HTMLTableCellElement> & { children: React.ReactNode; className?: string }) {
  return (
    <th {...rest} className={`${STICKY} h-10 border-b border-line bg-panel px-3 text-left align-middle text-small font-medium wrap-break-word text-muted first:pl-5 last:pr-5 ${className}`}>
      {children}
    </th>
  );
}

/** A table cell. Every row is 48px, whether it holds one line or two. Numbers go right-aligned (`text-right num`). */
export function Td({ children, className = "", ...rest }: React.TdHTMLAttributes<HTMLTableCellElement> & { children: React.ReactNode; className?: string }) {
  return (
    <td {...rest} className={`h-12 border-b border-line px-3 pt-1 pb-[3px] text-body wrap-break-word first:pl-5 last:pr-5 ${className}`}>
      {children}
    </td>
  );
}

/** Page content stays centered and no wider than this, so wide screens don't stretch one side. */
export const WIDE = "mx-auto w-full max-w-[1280px]";
/** The scrolling page itself: 32px at the sides and 24px on top, 16px on a phone. */
const PAGE = "h-full overflow-y-auto bg-panel px-4 pt-4 pb-10 md:px-8 md:pt-6 md:[scrollbar-gutter:stable]";

export type IconButtonVariant = "primary" | "secondary" | "plain" | "dark";

/** A button that is only an icon: a square as tall as every other control. The label shows as a tooltip on hover and keyboard
 *  focus, and is read by screen readers. */
export function IconButton({
  label,
  variant = "plain",
  tip = "bottom",
  align = "center",
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: IconButtonVariant; tip?: "top" | "bottom"; align?: "center" | "start" | "end" }) {
  const look =
    variant === "primary"
      ? "border-transparent bg-brand text-white hover:bg-brand-hover"
      : variant === "secondary"
        ? "border-line bg-panel text-ink hover:bg-hover"
        : variant === "dark"
          ? "border-transparent text-white hover:bg-slate"
          : "border-transparent text-muted hover:bg-hover hover:text-ink";
  const ref = useRef<HTMLButtonElement>(null);
  const hover = useTip();
  const at = `${tip}${align === "center" ? "" : `-${align}`}` as "top" | "bottom" | "top-start" | "top-end" | "bottom-start" | "bottom-end";
  // Our tooltip handlers run first, then the caller's own.
  const on = (k: keyof typeof hover.handlers) => (e: never) => {
    (hover.handlers[k] as (e: unknown) => void)(e);
    (props[k] as ((e: unknown) => void) | undefined)?.(e);
  };
  return (
    <button
      type="button"
      {...props}
      ref={ref}
      onPointerEnter={on("onPointerEnter")}
      onPointerLeave={on("onPointerLeave")}
      onPointerDown={on("onPointerDown")}
      onFocus={on("onFocus")}
      onBlur={on("onBlur")}
      aria-label={label}
      className={`btn relative inline-flex size-9 shrink-0 items-center justify-center rounded-md border max-md:size-11 disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 ${look} ${className}`}
    >
      {children}
      {hover.on && !props.disabled ? <Tip anchor={ref} text={label} placement={at} /> : null}
    </button>
  );
}

/** The one look for a text box: white, a thin line, 6px corners, the pulse-blue ring on focus. Set
 *  `aria-invalid` for the error border. */
export const inputClass =
  "h-9 max-md:h-11 w-full rounded-md border border-line-strong bg-panel px-3 text-body text-ink outline-none transition-[border-color,box-shadow] duration-[var(--dur-hover)] placeholder:text-muted focus:border-brand focus:shadow-focus aria-[invalid=true]:border-danger disabled:bg-paper disabled:text-muted";
export const areaClass =
  "w-full rounded-md border border-line-strong bg-panel px-3 py-2 text-body text-ink outline-none transition-[border-color,box-shadow] duration-[var(--dur-hover)] placeholder:text-muted focus:border-brand focus:shadow-focus aria-[invalid=true]:border-danger disabled:bg-paper disabled:text-muted";

export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputClass} ${className}`} />;
}

export function TextArea({ className = "", ...props }: React.ComponentProps<"textarea">) {
  return <textarea {...props} className={`${areaClass} ${className}`} />;
}

/** A small ink label over its control, and the error under it in red. `aside` sits on the right of the label; `row`
 *  puts label and control side by side. */
export function Field({ label, aside, row = false, error, children }: { label: string; aside?: React.ReactNode; row?: boolean; error?: string; children: React.ReactNode }) {
  const err = error ? <p className="mt-1 wrap-break-word text-danger">{plainError(error)}</p> : null;
  if (row)
    return (
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[160px_1fr] sm:gap-4">
        <span className="text-body font-medium wrap-break-word text-ink">{label}</span>
        <div className="min-w-0">
          {children}
          {err}
        </div>
      </div>
    );
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-x-2">
        <span className="min-w-0 flex-1 text-body font-medium wrap-break-word text-ink">{label}</span>
        {aside}
      </div>
      {children}
      {err}
    </div>
  );
}

/** An on/off switch: blue when on. */
export function Switch({ on, label, disabled, onChange }: { on: boolean; label: string; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={`relative h-6 w-11 shrink-0 rounded-md transition-colors duration-[var(--dur-hover)] ease-[var(--ease)] disabled:cursor-not-allowed disabled:opacity-40 ${on ? "bg-brand" : "bg-line-strong"}`}>
      <span className={`absolute top-[2px] left-[2px] flex size-5 items-center justify-center rounded-xs bg-white text-brand transition-transform duration-[var(--dur-panel)] ease-[var(--spring)] ${on ? "translate-x-5" : ""}`}>
        {on ? (
          <span className="draw-in flex">
            <Check size={12} />
          </span>
        ) : null}
      </span>
    </button>
  );
}

/** Copies text, then shows a check for a moment. */
export function CopyButton({ text, label = "Copy", onCopy }: { text: string; label?: string; onCopy?: () => void }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1500);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <IconButton label={done ? "Copied" : label} onClick={() => void navigator.clipboard.writeText(text).then(() => (setDone(true), onCopy?.()))}>
      {done ? <Check size={16} /> : <Copy size={16} />}
    </IconButton>
  );
}
