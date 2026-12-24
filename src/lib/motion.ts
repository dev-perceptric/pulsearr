// Motion on the brand's tokens (`--dur-*` and `--ease` in globals.css, docs/brand.md section 11), played with the Web
// Animations API, so a part can move in and out without new CSS. Only transform and opacity move. When someone has
// asked their computer to reduce motion, things still fade and nothing moves. Menus grow a little from what opened them,
// dialogs from their middle, and sheets slide in. What closes leaves quicker than it came.

const token = (name: string, fallback: string) => (typeof document === "undefined" ? fallback : getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback);
const ms = (v: string) => (v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000);

/** The speeds: what leaves and tooltips, menus, and panels (sheets, dialogs, messages). */
export const speed = {
  instant: () => ms(token("--dur-instant", "120ms")),
  menu: () => ms(token("--dur-menu", "180ms")),
  panel: () => ms(token("--dur-panel", "280ms")),
};
export const ease = {
  /** For everything that enters or leaves. */
  out: () => token("--ease", "cubic-bezier(0.23, 1, 0.32, 1)"),
  drawer: () => token("--ease-drawer", "cubic-bezier(0.32, 0.72, 0, 1)"),
};

const canPlay = () => typeof window !== "undefined" && "animate" in Element.prototype;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The same frames with only their fade. */
export const fadeOnly = (frames: Keyframe[]): Keyframe[] => frames.map((f) => (f.opacity == null ? {} : { opacity: f.opacity }));

/** Plays frames on an element. Resolves when done, or at once when the element is gone. */
export function play(el: Element | null | undefined, frames: Keyframe[], duration: number, o: { leaving?: boolean; easing?: string } = {}): Promise<void> {
  if (!el || !canPlay()) return Promise.resolve();
  const seen = calm() ? fadeOnly(frames) : frames;
  if (seen.every((f) => !Object.keys(f).length)) return Promise.resolve();
  return el
    .animate(seen, { duration, easing: o.easing ?? ease.out(), fill: o.leaving ? "forwards" : "backwards" })
    .finished.then(
      () => {},
      () => {},
    );
}

type Box = { left: number; top: number; width: number; height: number };
/** Where a menu grows from: the middle of what opened it, on the edge that faces it. */
export function originOf(anchor: Box, box: Box): string {
  const x = Math.min(Math.max(anchor.left + anchor.width / 2 - box.left, 0), box.width);
  const y = Math.min(Math.max(anchor.top + anchor.height / 2 - box.top, 0), box.height);
  return `${Math.round(x)}px ${Math.round(y)}px`;
}

/** A menu, picker or tooltip appears, growing from what opened it. One opened with the keyboard is there at once. */
export function popIn(el: HTMLElement | null | undefined, anchor: Element | null | undefined, tip = false): Promise<void> {
  if (!el) return Promise.resolve();
  if (!tip && anchor && (anchor.matches(":focus-visible") || anchor.querySelector(":focus-visible"))) return Promise.resolve();
  if (anchor) el.style.transformOrigin = originOf(anchor.getBoundingClientRect(), el.getBoundingClientRect());
  return play(el, [{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], tip ? speed.instant() : speed.menu());
}

/** A dialog appears: it fades and grows from 97%. */
export const dialogIn = (el: Element | null | undefined) => play(el, [{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], speed.panel());
export const dialogOut = (el: Element | null | undefined) => play(el, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.98)" }], speed.instant(), { leaving: true });

/** The dim layer behind a dialog or sheet. */
export const fadeIn = (el: Element | null | undefined) => play(el, [{ opacity: 0 }, { opacity: 1 }], speed.panel());
export const fadeOut = (el: Element | null | undefined) => play(el, [{ opacity: 1 }, { opacity: 0 }], speed.instant(), { leaving: true });

/** A side sheet slides all the way in from its edge; on a phone, where it's a bottom sheet, it comes up from below. */
const sheetEdge = (side: "left" | "right") => (window.matchMedia("(max-width: 767px)").matches ? "translateY(100%)" : `translateX(${side === "right" ? 100 : -100}%)`);
export const sheetIn = (el: Element | null | undefined, side: "left" | "right" = "right") =>
  el && calm() ? fadeIn(el) : play(el, [{ transform: sheetEdge(side) }, { transform: "none" }], speed.panel(), { easing: ease.drawer() });
export const sheetOut = (el: Element | null | undefined, side: "left" | "right" = "right") =>
  el && calm() ? fadeOut(el) : play(el, [{ transform: "none" }, { transform: sheetEdge(side) }], speed.menu(), { leaving: true, easing: ease.drawer() });

/** A message comes up from the bottom of the screen, and sinks back a little as it goes. */
export const messageIn = (el: Element | null | undefined) => play(el, [{ opacity: 0, transform: "translateY(100%)" }, { opacity: 1, transform: "none" }], speed.panel());
export const messageOut = (el: Element | null | undefined) => play(el, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(8px)" }], speed.menu(), { leaving: true });

/**
 * Lets something fade after React has taken it away. Call it from a layout effect's clean-up: if the element does leave
 * the page, a copy of it takes its place, plays `out` and goes. The copy has no name, role or id, and can't be pressed.
 */
export function leave(el: HTMLElement | null, out: (copy: HTMLElement) => Promise<unknown>) {
  if (!el || !canPlay()) return;
  const parent = el.parentElement;
  const copy = el.cloneNode(true) as HTMLElement;
  // Typed text lives beside the page, not in it, so it's carried over by hand.
  const typed = el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
  copy.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea").forEach((c, i) => (c.value = typed[i]!.value));
  for (const n of [copy, ...copy.querySelectorAll("*")]) for (const a of ["id", "role", "name", "autofocus", "data-floating", "aria-modal", "aria-label"]) n.removeAttribute(a);
  copy.classList.add("leaving");
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  const scrolled = el.scrollTop;
  queueMicrotask(() => {
    if (el.isConnected) return;
    (parent?.isConnected ? parent : document.body).appendChild(copy);
    copy.scrollTop = scrolled;
    void out(copy).then(() => copy.remove());
  });
}
