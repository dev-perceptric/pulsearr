// The pricing page. `npm run homepage` turns it into site/pricing/index.html (scripts/homepage.mjs). The prices are the app's own
// (src/lib/plans.ts), and every promise here is one the app keeps (docs/plans.md), so change them together.
import { HELLO, PLAN_NAMES, SIZES } from "../src/lib/plans.ts";
import { alias, count, each, face, icon, initials, logo, mark } from "./draw.ts";
import { features } from "./features.ts";
import { APP, foot, head, HOME, LINKS, PRICING } from "./shell.ts";

const first = SIZES[0]!;
const NAV = LINKS.map(([h, t]) => (h === "#pricing" ? (["#main", t] as const) : ([`/${h}`, t] as const)));

const ANALYTICS = ["Visitors, channels, campaigns and countries", "New MRR beside every channel, from Stripe", "Real names for people who sign in or pay", "Each customer's path from first visit to payment", "Goals and a live feed", "Invites for your whole team"];
const COMPANIES = ["Everything in Analytics", `Up to <b data-named>${count(first.named)}</b> companies named a month`, "Each company's industry and size", "The pages every company read, and how often it came back", "A score that puts likely buyers at the top", "An alert when a company you're watching returns"];

const plan = (p: { key: "analytics" | "companies"; name: string; what: string; list: string[]; strong?: boolean }) => `
<li>
  <h2>${p.name}</h2>
  <p class="for">${p.what}</p>
  <p class="cost"><b data-price="${p.key}">$${first[p.key]}</b> a month</p>
  <p class="year" data-year="${p.key}">Billed monthly</p>
  <a class="button big${p.strong ? "" : " line"}" href="${APP}/">Try it free for 14 days</a>
  <ul class="gets">${each(p.list, (t) => `<li>${icon("check", 18)}<span>${t}</span></li>`)}</ul>
</li>`;

const ROWS = [
  { id: "4be2c6d8-17f3-49a5-8c0d-e90a7b35f618", source: "ChatGPT", logo: "chatgpt", pages: "/pricing, /compare", company: "Fernhollow Labs", about: "Software, 51–200 people", score: 74 },
  { id: "0c19b7e2-88a4-4f60-9b1e-5b7f3e0a1c2d", known: "Oren Petrossi", source: "Reddit", logo: "reddit", pages: "/blog, /signup", company: "Quarry &amp; Pine", about: "Architecture, 11–50 people", score: 61 },
  { id: "71e3a94c-5d0b-4c11-8a2f-6b2f0c9d41aa", source: "Google", logo: "google", pages: "/features", company: "Northgate Freight", about: "Logistics, 201–500 people", score: 18 },
  { id: "9d5f01a7-2c64-4e8b-b3d9-13c8e7f6a052", source: "Product Hunt", logo: "product-hunt", pages: "/", company: "", about: "On home internet", score: 0 },
];

const same = () => `
<section class="same" aria-labelledby="same-title">
  <div class="head"><h2 id="same-title">What Companies adds</h2><p>Here are four visitors to the same website. Analytics shows the white columns, and Companies fills in the blue ones.</p></div>
  <div class="app"><table>
    <thead>
      <tr><th scope="col">Analytics</th><td class="wide" colspan="2"></td><th scope="colgroup" colspan="2" class="add">Companies</th></tr>
      <tr><th scope="col">Visitor</th><th scope="col" class="wide">Came from</th><th scope="col" class="wide">Pages</th><th scope="col" class="add">Company</th><th scope="col" class="n add">Score</th></tr>
    </thead>
    <tbody>${each(ROWS, (r) => `<tr><th scope="row"><span class="with">${r.known ? initials(r.known) : face(r.id, 32)}<span class="${r.known ? "strong" : ""}">${r.known ?? alias(r.id)}</span></span></th><td class="wide"><span class="with">${logo(r.logo)}${r.source}</span></td><td class="wide">${r.pages}</td><td class="add">${r.company ? `<b>${r.company}</b>` : `<span class="none">No company found</span>`}<span class="sub">${r.about}</span></td><td class="n add">${r.score ? `<b>${r.score}</b>` : `<span class="none">—</span>`}</td></tr>`)}</tbody>
  </table></div>
  <p class="same-note">These people and companies are made up.</p>
</section>`;

const FAQ = [
  { q: "What counts as an event?", a: "A page view, a goal or a sign-in. Someone who reads three pages and starts a trial makes about four events, so 10,000 events is often a few thousand visitors." },
  { q: "What if I go over my limit?", a: "We keep counting, so you won't have a gap in your data. We'll email you, and you can move to the next size when you're ready." },
  { q: "Will I see a company for every visitor?", a: "No, and that's normal. Companies are found through the network someone is on, so visits from an office are the likeliest to match. Home and mobile internet usually won't. A company only counts toward your limit when we find one." },
  { q: "Can you tell me who an anonymous person is?", a: "No. You'll see their company when we can find it. A person's own name shows up once they sign in to your product or pay you." },
  { q: "What about visitors in Europe?", a: "Company names start switched off for visitors in the EU, the UK and Switzerland, because privacy rules are stricter there. Everything in Analytics still works for them." },
  { q: "Can I switch plans or cancel?", a: "Yes, any time. If PulseARR isn't right for you, we'll refund your first payment in full within 14 days." },
];

export const pricingPage = (parts: { css: string; js: string }) => `${head({ title: "PulseARR pricing", about: "PulseARR starts at $9 a month for website and revenue analytics. Add company names from $29.", address: `${HOME.slice(0, -1)}${PRICING}`, css: parts.css })}
<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="/" aria-label="PulseARR, to the homepage">${mark(24)}<span>PulseARR</span></a>
    <nav class="links" aria-label="Main">${each(NAV, ([h, t]) => `<a href="${h}">${t}</a>`)}</nav>
    <a class="login" href="${APP}/">Log in</a>
    <a class="button" href="${APP}/">Try it free</a>
    <button type="button" class="burger" id="burger" aria-expanded="false" aria-controls="menu" aria-label="Menu"><span class="is-off">${icon("menu", 22)}</span><span class="is-on">${icon("x", 22)}</span></button>
  </div>
  <nav class="menu" id="menu" aria-label="Menu" hidden>${each([...NAV, [`${APP}/`, "Log in"]] as const, ([h, t]) => `<a href="${h}">${t}</a>`)}</nav>
</header>
<main id="main"><div class="wrap">
<section aria-labelledby="price-title">
  <div class="price-head"><h1 id="price-title">Pay for the traffic you get</h1><p class="lead">See which channels bring in revenue from $9&nbsp;a&nbsp;month. If you sell to businesses, you can add the names of the companies that visit.</p></div>
  <div class="offer">
    <div class="traffic">
      <div>
        <label for="events">Up to <output id="events-now" for="events">${count(first.events)}</output> events a month</label>
        <div class="slide"><input type="range" id="events" min="0" max="${SIZES.length - 1}" step="1" value="0" aria-valuetext="${count(first.events)} events a month" autocomplete="off"></div>
        <div class="stops" aria-hidden="true">${each(SIZES, (s, i) => `<span${i ? "" : ' class="on"'}>${s.short}</span>`)}</div>
      </div>
      <div class="billing" role="group" aria-label="How you pay"><button type="button" data-bill="month" aria-pressed="true">Monthly</button><button type="button" data-bill="year" aria-pressed="false">Yearly, 20% off</button></div>
    </div>
    <ul class="pair">
      ${plan({ key: "analytics", name: PLAN_NAMES.analytics, what: "See where visitors come from and which channels bring in paying customers.", list: ANALYTICS })}
      ${plan({ key: "companies", name: PLAN_NAMES.companies, what: "Also see which businesses are looking, so you know who to talk to first.", list: COMPANIES, strong: true })}
    </ul>
  </div>
  <p class="after">You don't need a card to try it. If you get more than a million events a month, write to <a href="mailto:${HELLO}">${HELLO}</a>.</p>
</section>
<section class="everything" id="features" aria-labelledby="all-title">
  <div class="head"><h2 id="all-title">Everything you get</h2><p>MRR is the monthly recurring revenue from your subscriptions. PulseARR puts it next to your traffic, and here's all that comes with it.</p></div>
  ${features()}
</section>
${same()}
<section class="faq page-faq" aria-labelledby="faq-title">
  <div><h2 id="faq-title">Questions about pricing</h2></div>
  <div>${each(FAQ, (f) => `<details><summary>${f.q}${icon("plus", 20)}</summary><p>${f.a}</p></details>`)}</div>
</section>
</div>
<section class="end" aria-labelledby="end-title"><div class="end-main">
  <svg class="la" id="otto" viewBox="40 34 320 288" width="240" height="216" aria-hidden="true"></svg>
  <h2 id="end-title">Try it on your own traffic</h2>
  <p>Add one script, connect Stripe, and have a look around for 14 days. We're happy to help if you get stuck.</p>
  <a class="button light" href="${APP}/">Try it free for 14 days</a>
</div></section>
</main>
${foot("/", "© 2026 PulseARR. Logos belong to their owners, and showing one doesn't mean that company works with us.")}
<script>${parts.js}</script>
</body>
</html>
`;
