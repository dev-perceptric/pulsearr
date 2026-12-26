// The plan picker on the homepage and the pricing page: a traffic slider, monthly or yearly, and a card for each plan, under
// the free one. The
// prices are the app's own (src/lib/plans.ts), and every line is something the app does. plans-main.ts moves it.
import { FREE_EVENTS, HELLO, PLAN_NAMES, SIZES, type PlanId } from "../src/lib/plans.ts";
import { count, each, icon } from "./draw.ts";
import { COMPANIES_OUT, SOON } from "./features.ts";

const first = SIZES[0]!;

/** The free plan (033_free_plan.sql): everything in Analytics, on one website. */
const FREE = [`Your first <b>${count(FREE_EVENTS)}</b> events`, "1 website", "Everything in Analytics", "No time limit"];
/** The same lines on both cards, in the same order. The last ones are only in Companies. */
const BOTH = [`Up to <b data-events>${count(first.events)}</b> events a month`, "Up to 20 websites", "Your whole team", "13 months of visitor history", "New MRR beside every channel, from Stripe", "Each customer's path to their first payment", "17 subscription metrics", "Goals and a live feed", "MCP server for Claude, ChatGPT and other AI apps"];
const EXTRA: [without: string, with_: string][] = [
  ["Company names", `Up to <b data-named>${count(first.named)}</b> companies named a month`],
  ["Company size and industry", "Company size and industry"],
  ["Scores for likely buyers", "Scores for likely buyers"],
  ["Alerts when a company returns", "Alerts when a company returns"],
];
const WHAT: Record<PlanId, string> = {
  analytics: "See where visitors come from, and which channels bring in paying customers.",
  companies: "Also see which businesses are looking, so you know who to talk to first.",
};
const line = (t: string, on = true) => `<li${on ? "" : ' class="off"'}>${icon(on ? "check" : "x", 18)}<span>${on ? "" : '<span class="hide">Not included: </span>'}${t}</span></li>`;

/** `h` is the heading each plan's name gets, `href` and `go` its button, and `free` the free plan's. */
export const picker = (p: { h: "h2" | "h3"; href: string; go: string; free: string }) => `
<div class="picker">
  <div class="free">
    <div><${p.h}>Free</${p.h}><p class="cost"><b>$0</b> to start</p></div>
    <ul class="gets">${each(FREE, (t) => line(t))}</ul>
    <div><a class="button big" href="${p.href}">${p.free}</a><p class="due">No card needed</p></div>
  </div>
  <div class="traffic">
    <div class="slide">
      <output class="now" id="events-now" for="events">Up to <b data-events>${count(first.events)}</b> events a month</output>
      <input type="range" id="events" min="0" max="${SIZES.length - 1}" step="1" value="0" aria-label="Events a month" aria-valuetext="${count(first.events)} events a month" autocomplete="off">
      <div class="stops" aria-hidden="true">${each(SIZES, (s, i) => `<span${i ? "" : ' class="on"'}>${s.short}</span>`)}</div>
    </div>
    <div class="billing" role="group" aria-label="How you pay"><button type="button" data-bill="month" aria-pressed="true">Monthly</button><button type="button" data-bill="year" aria-pressed="false">Yearly, 20% off</button></div>
  </div>
  <ul class="cards">${each(["analytics", "companies"] as const, (key) => `
    <li${key === "companies" ? ' class="plus"' : ""}>
      <${p.h}>${PLAN_NAMES[key]}${key === "companies" && !COMPANIES_OUT ? SOON : ""}</${p.h}>
      <p class="for">${WHAT[key]}</p>
      <p class="cost"><b data-price="${key}">$${first[key]}</b> a month</p>
      <p class="year" data-year="${key}">Billed monthly</p>
      <ul class="gets">${each(BOTH, (t) => line(t))}${each(EXTRA, ([without, with_]) => (key === "companies" ? line(with_) : line(without, false)))}</ul>
      <a class="button big" href="${p.href}">${p.go}</a>
      <p class="due">Start on the free plan. No card needed.</p>
    </li>`)}
  </ul>
  <p class="after">An event is a page view, a goal or a sign-in. If you get more than a million a month, write to <a href="mailto:${HELLO}">${HELLO}</a>.</p>
</div>`;
