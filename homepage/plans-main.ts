// Moves the plan picker (plans.ts). Without it the page shows the first size, paid monthly.
import { cents, monthly, SIZES } from "../src/lib/plans.ts";

const count = (n: number) => n.toLocaleString("en-US");

export function mountPlans() {
  const box = document.querySelector<HTMLElement>(".picker")!;
  const all = <T extends HTMLElement = HTMLElement>(q: string) => [...box.querySelectorAll<T>(q)];
  const slider = box.querySelector<HTMLInputElement>("#events")!;
  const bills = all<HTMLButtonElement>("[data-bill]");
  let yearly = false;
  const paint = () => {
    const at = Number(slider.value);
    const step = SIZES[at]!;
    slider.parentElement!.style.setProperty("--at", String(at / (SIZES.length - 1)));
    slider.setAttribute("aria-valuetext", `${count(step.events)} events a month`);
    all(".stops span").forEach((s, i) => s.classList.toggle("on", i === at));
    for (const el of all("[data-events]")) el.textContent = count(step.events);
    for (const el of all("[data-named]")) el.textContent = count(step.named);
    for (const key of ["analytics", "companies"] as const) {
      const pick = { plan: key, events: step.events, every: yearly ? "year" : "month" } as const;
      box.querySelector(`[data-price="${key}"]`)!.textContent = `$${monthly(pick)}`;
      box.querySelector(`[data-year="${key}"]`)!.textContent = yearly ? `$${count(cents(pick) / 100)} billed once a year` : "Billed monthly";
    }
  };
  slider.addEventListener("input", paint);
  for (const b of bills)
    b.addEventListener("click", () => {
      yearly = b.dataset.bill === "year";
      for (const o of bills) o.setAttribute("aria-pressed", String(o === b));
      paint();
    });
  paint();
}
