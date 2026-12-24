// The slider, the billing switch and the menu. Without it the page shows the first size, paid monthly.
import { mountScene } from "../src/components/otto/stage.ts";
import { mountPlans } from "./plans-main.ts";

const id = <T extends Element = HTMLElement>(name: string) => document.getElementById(name) as unknown as T;
mountPlans();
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
