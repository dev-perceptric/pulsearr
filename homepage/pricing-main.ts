// The slider, the billing switch and the menu. Without it the page shows the first size, paid monthly.
import { mountScene } from "../src/components/otto/stage.ts";
import { cents, monthly, SIZES } from "../src/lib/plans.ts";

const id = <T extends Element = HTMLElement>(name: string) => document.getElementById(name) as unknown as T;
const all = <T extends HTMLElement = HTMLElement>(q: string) => [...document.querySelectorAll<T>(q)];
const count = (n: number) => n.toLocaleString("en-US");

const slider = id<HTMLInputElement>("events");
const bills = all<HTMLButtonElement>("[data-bill]");
let yearly = false;
function paint() {
  const at = Number(slider.value);
  const step = SIZES[at]!;
  slider.parentElement!.style.setProperty("--at", String(at / (SIZES.length - 1)));
  slider.setAttribute("aria-valuetext", `${count(step.events)} events a month`);
  id("events-now").textContent = count(step.events);
  all(".stops span").forEach((s, i) => s.classList.toggle("on", i === at));
  for (const el of all("[data-named]")) el.textContent = count(step.named);
  for (const key of ["analytics", "companies"] as const) {
    const pick = { plan: key, events: step.events, every: yearly ? "year" : "month" } as const;
    document.querySelector(`[data-price="${key}"]`)!.textContent = `$${monthly(pick)}`;
    document.querySelector(`[data-year="${key}"]`)!.textContent = yearly ? `$${count(cents(pick) / 100)} billed once a year` : "Billed monthly";
  }
}
slider.addEventListener("input", paint);
for (const b of bills)
  b.addEventListener("click", () => {
    yearly = b.dataset.bill === "year";
    for (const o of bills) o.setAttribute("aria-pressed", String(o === b));
    paint();
  });
paint();
mountScene(id("otto"), "hello");

const burger = id<HTMLButtonElement>("burger");
const menu = id("menu");
const open = (on: boolean) => {
  menu.hidden = !on;
  burger.setAttribute("aria-expanded", String(on));
};
burger.addEventListener("click", () => open(menu.hidden));
menu.addEventListener("click", (e) => (e.target as Element).closest("a") && open(false));
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || menu.hidden) return;
  open(false);
  burger.focus();
});
