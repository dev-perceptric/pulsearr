// The homepage's words and markup. `npm run homepage` turns it into site/index.html (scripts/homepage.mjs).
import { landDots, ROWS, STEP, TOP, countryPoint } from "../src/lib/world.ts";
import { alias, count, each, esc, face, flag, icon, initials, logo, mark, money } from "./draw.ts";
import { COUNTRIES, DEVICES, FEED, GOAL, PAGES, PEOPLE, PLANS, RANKED, REVENUE, RULES, SOURCES, STORY, TOTAL, WEEK_LABELS, WEEKS, yearly } from "./sample.ts";

const APP = "https://app.pulsearr.com";
const TITLE = "PulseARR: see which channels bring in paying customers";
const ABOUT = "A Google Analytics alternative for SaaS. Connect Stripe and see the new revenue behind your traffic. Free up to $20K in monthly recurring revenue.";

const arrow = icon("arrow-right", 18);
const more = (href: string, text: string) => `<a class="more" href="${href}">${text}${arrow}</a>`;
const sourceName = (s: { name?: string; source?: string; logo?: string }) => `<span class="with">${s.logo ? logo(s.logo) : icon("mouse-pointer-click", 18)}${esc(s.name ?? s.source ?? "")}</span>`;
const bar = (share: number, kind = "") => `<i class="bar ${kind}" style="--w:${Math.max(share * 100, 0.8).toFixed(1)}%"></i>`;

/* ---------- the product panel ---------- */

const channels = () => {
  const top = Math.max(...SOURCES.map((s) => s.newMrr));
  return `
  <div class="app two">
    <div class="app-main">
      <table>
        <thead><tr><th scope="col">Source</th><th scope="col" class="n">Visitors</th><th scope="col" class="n wide">New customers</th><th scope="col" class="n">New MRR</th></tr></thead>
        <tbody>${each(SOURCES, (s) => `<tr>${`<th scope="row">${bar(s.newMrr / top)}${sourceName(s)}</th>`}<td class="n">${count(s.visitors)}</td><td class="n wide">${s.customers}</td><td class="n strong">${money(s.newMrr)}</td></tr>`)}</tbody>
      </table>
    </div>
    <div class="app-side">
      <div class="says">
        <svg class="la otto-face" id="otto-face" viewBox="28 12 144 144" width="44" height="44" aria-hidden="true"></svg>
        <p>ChatGPT sent ${count(SOURCES[0]!.visitors)} of your ${count(TOTAL.visitors)} visitors and brought ${Math.round((SOURCES[0]!.newMrr / TOTAL.newMrr) * 100)}% of your new MRR.</p>
      </div>
      <dl class="facts">
        <div><dt>Visitors</dt><dd>${count(TOTAL.visitors)}</dd></div>
        <div><dt>New MRR</dt><dd>${money(TOTAL.newMrr)}</dd></div>
        <div><dt>Visitors who became customers</dt><dd>${((TOTAL.customers / TOTAL.visitors) * 100).toFixed(2)}%</dd></div>
        <div><dt>New MRR per visitor</dt><dd>$${(TOTAL.newMrr / TOTAL.visitors).toFixed(2)}</dd></div>
      </dl>
    </div>
  </div>`;
};

const visitors = () => `
  <div class="app">
    <table class="people">
      <thead><tr><th scope="col">Visitor</th><th scope="col">First source</th><th scope="col" class="wide">First page</th><th scope="col" class="n wide">Visits</th><th scope="col" class="n wide">Last seen</th><th scope="col" class="n">MRR</th></tr></thead>
      <tbody>${each(
        PEOPLE,
        (p) => `<tr><th scope="row"><span class="with">${p.known ? initials(p.known) : face(p.id, 32)}<span class="${p.known ? "strong" : "muted"}">${esc(p.known ?? alias(p.id))}</span></span></th><td>${sourceName(p)}</td><td class="wide">${p.page}</td><td class="n wide">${p.visits}</td><td class="n wide">${p.seen}</td><td class="n strong">${p.mrr ? money(p.mrr) : "—"}</td></tr>`,
      )}</tbody>
    </table>
  </div>`;

const revenue = () => {
  const n = WEEKS.new.length;
  const [w, h, left] = [720, 340, 88];
  const step = (w - left) / n;
  const up = (i: number) => WEEKS.new[i]! + WEEKS.expansion[i]! + WEEKS.reactivation[i]!;
  const down = (i: number) => WEEKS.contraction[i]! + WEEKS.churn[i]!;
  const y = (v: number) => 276 - v * 0.15;
  let now = REVENUE.mrr - REVENUE.net;
  const line = WEEKS.new.map((_, i) => (now += up(i) + down(i)));
  const ly = (v: number) => 306 - ((v - 12_500) / 12_500) * 282;
  const x = (i: number) => left + step * i + step / 2;
  const path = line.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${ly(v).toFixed(1)}`).join("");
  const grid = (vals: number[], at: (v: number) => number, say: (v: number) => string) => each(vals, (v) => `<line class="grid" x1="${left}" x2="${w}" y1="${at(v).toFixed(1)}" y2="${at(v).toFixed(1)}"/><text class="tick" x="0" y="${(at(v) + 4).toFixed(1)}">${say(v)}</text>`);
  const dates = each(WEEK_LABELS, (t, i) => `<text class="tick" text-anchor="middle" x="${x(i * 3).toFixed(1)}" y="334">${t}</text>`);
  const rect = (i: number, from: number, to: number, kind: string) => (from === to ? "" : `<rect class="${kind}" x="${(x(i) - 15).toFixed(1)}" y="${y(Math.max(from, to)).toFixed(1)}" width="30" height="${(Math.abs(to - from) * 0.15).toFixed(1)}" rx="1.5"/>`);
  return `
  <div class="app money">
    <dl class="strip">
      <div><dt>MRR</dt><dd>${money(REVENUE.mrr)}</dd></div>
      <div><dt>ARR</dt><dd>${money(REVENUE.mrr * 12)}</dd></div>
      <div><dt>Net new MRR</dt><dd>${money(REVENUE.net)}</dd></div>
      <div><dt>Active customers</dt><dd>${REVENUE.customers}</dd></div>
    </dl>
    <div class="charts">
      <figure>
        <figcaption>MRR, last 90 days</figcaption>
        <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="MRR grew from ${money(REVENUE.mrr - REVENUE.net)} to ${money(REVENUE.mrr)} over 90 days.">${grid([15_000, 20_000, 25_000], ly, (v) => `$${v / 1000}K`)}<path class="area" d="${path}L${x(n - 1).toFixed(1)} 306L${x(0).toFixed(1)} 306Z"/><path class="line" d="${path}"/><circle class="end" cx="${x(n - 1).toFixed(1)}" cy="${ly(line[n - 1]!).toFixed(1)}" r="5"/>${dates}</svg>
      </figure>
      <figure>
        <figcaption>What changed each week <span class="keys"><i class="k-new"></i>Added <i class="k-lost"></i>Lost</span></figcaption>
        <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Each week added more MRR than it lost.">${grid([1500, 1000, 500, 0], y, (v) => (v ? `$${count(v)}` : "$0"))}${each(WEEKS.new, (_, i) => rect(i, 0, up(i), "added") + rect(i, 0, down(i), "lost"))}${dates}</svg>
      </figure>
    </div>
  </div>`;
};

const feed = () => `
  <div class="app">
    <ul class="feed">${each(FEED, (m) => `<li><span class="event ${m.tone ?? ""}">${icon(m.icon, 18)}</span><span class="who"><b>${esc(m.who)}</b><span>${m.what}</span></span><span class="from">${sourceName({ name: m.from, logo: m.logo })}</span><span class="when">${m.when}</span><b class="n ${m.tone === "bad" ? "bad" : ""}">${m.amount}</b></li>`)}</ul>
  </div>`;

const TABS = [
  { id: "channels", icon: "share-2", label: "Channels", title: "See which channels pay", text: "Every customer is matched to the visit that first brought them, so you can compare channels by the revenue they add. New MRR is the monthly revenue your new customers bring.", body: channels },
  { id: "visitors", icon: "users", label: "Visitors", title: "See who's on your site", text: "New visitors get a made-up name and a face, which makes them easy to tell apart. Once someone signs up or pays, you'll see who they are.", body: visitors },
  { id: "revenue", icon: "circle-dollar-sign", label: "Revenue", title: "See how your MRR moves", text: "MRR, or monthly recurring revenue, is what your subscriptions bring in each month. You'll see what was added, what was lost and which customers are behind each change.", body: revenue },
  { id: "feed", icon: "bell", label: "Feed", title: "See new customers arrive", text: "New customers, upgrades and cancellations show up as they happen, so you can thank someone or reach out while it's fresh.", body: feed },
];

const panel = () => `
<div class="product" id="product">
  <div class="tabs">
    <div role="tablist" aria-label="Parts of PulseARR">${each(TABS, (t, i) => `<button type="button" role="tab" id="tab-${t.id}" aria-controls="panel-${t.id}" aria-selected="${!i}"${i ? ' tabindex="-1"' : ""}>${icon(t.icon, 18)}<span>${t.label}</span></button>`)}</div>
    <button type="button" class="pause" id="pause" aria-pressed="false" aria-label="Pause the moving parts of this page"><span class="is-on">${icon("pause", 18)}</span><span class="is-off">${icon("play", 18)}</span></button>
  </div>
  <div class="stack">${each(
    TABS,
    (t, i) => `<div role="tabpanel" id="panel-${t.id}" aria-labelledby="tab-${t.id}" class="panel${i ? "" : " on"}">
      <div class="panel-head"><div><h2>${t.title}</h2><p>${t.text}</p></div>${more(`${APP}/demo/${t.id}`, `Open ${t.label} in the demo`)}</div>
      ${t.body()}
    </div>`,
  )}</div>
  <p class="sample">Sample data from our demo account</p>
</div>`;

/* ---------- one customer's story ---------- */

const STEPS = [
  { icon: "footprints", title: "Finds you on ChatGPT", text: "Opens /compare/acme-vs-spreadsheets", when: "Dec 14" },
  { icon: "file-text", title: "Comes back for the prices", text: "Types your address in and reads /pricing", when: "Dec 17" },
  { icon: "user-round-check", title: "Signs up", text: "Your website tells PulseARR who signed in", when: "Dec 18" },
  { icon: "circle-dollar-sign", title: "Starts paying", text: "Stripe reports a new $99 plan", when: "Dec 21" },
];
/** What's known, and from which step on. */
const KNOWN = [
  { what: "First source", value: `<span class="with">${logo("chatgpt")}ChatGPT</span>`, from: 1 },
  { what: "First page", value: "/compare/acme-vs-spreadsheets", from: 1 },
  { what: "Country", value: `<span class="with">${flag("us")}United States</span>`, from: 1 },
  { what: "Visits", value: `<span data-at="1">1</span><span data-at="2">2</span><span data-at="3">3</span>`, from: 1 },
  { what: "Email", value: STORY.email.replace("@", "@<wbr>"), from: 3 },
  { what: "MRR", value: `<b class="paid-now">$99</b>`, from: 4 },
  { what: "Credit goes to", value: `<span class="with">${logo("chatgpt")}ChatGPT</span>`, from: 4 },
];

const story = () => `
<section class="story" id="features" aria-labelledby="story-title">
  <div class="head">
    <h2 id="story-title">Every customer starts as a visitor</h2>
    <p>At first you'll only see a made-up name. Press each step to see what you learn along the way.</p>
  </div>
  <div class="tale" data-step="4" id="tale">
    <ol class="path">${each(STEPS, (s, i) => `<li><button type="button" data-go="${i + 1}"${i === 3 ? ' aria-current="step"' : ""}><span class="event">${icon(s.icon, 18)}</span><span class="step-text"><b>${s.title}</b><span>${s.text}</span></span><span class="when">${s.when}</span></button></li>`)}</ol>
    <div class="profile">
      <div class="profile-head">
        <span class="portrait"><span class="is-anon">${face(STORY.id, 56)}</span><span class="is-known">${initials(STORY.name, 56)}</span></span>
        <span class="called"><b class="is-anon">${alias(STORY.id)}</b><b class="is-known">${STORY.name}</b><span class="status"><span data-stage="anon">Anonymous visitor</span><span data-stage="known">Signed up</span><span data-stage="paid">Paying customer</span></span></span>
      </div>
      <dl>${each(KNOWN, (k) => `<div data-from="${k.from}"><dt>${k.what}</dt><dd><span class="value">${k.value}</span><span class="unknown">Not known yet</span></dd></div>`)}</dl>
    </div>
  </div>
</section>`;

/* ---------- traffic beside revenue ---------- */

const ranks = () => {
  const byMoney = [...RANKED].sort((a, b) => b.newMrr - a.newMrr);
  const y = (i: number) => 28 + i * 56;
  const row = (s: (typeof RANKED)[number], value: string) => `<li${s.name === "ChatGPT" ? ' class="star"' : ""}><span class="chip-logo">${s.logo ? logo(s.logo) : icon("mouse-pointer-click", 18)}</span><span>${s.name}</span><b>${value}</b></li>`;
  return `
<section class="band" aria-labelledby="band-title">
  <div class="band-text">
    <h2 id="band-title">Your busiest channel may not be your best one</h2>
    <p>In this sample, ChatGPT sent the fewest visitors of these five sources and brought in the most new revenue. It's easy to miss that when you only look at traffic.</p>
    <a class="button light" href="${APP}/demo/channels">See it in the demo</a>
  </div>
  <div class="ranks">
    <div><h3>By visitors</h3><ol>${each(RANKED, (s) => row(s, count(s.visitors)))}</ol></div>
    <svg viewBox="0 0 120 280" preserveAspectRatio="none" aria-hidden="true">${each(RANKED, (s, i) => `<path${s.name === "ChatGPT" ? ' class="star"' : ""} d="M0 ${y(i)}C60 ${y(i)} 60 ${y(byMoney.indexOf(s))} 120 ${y(byMoney.indexOf(s))}"/>`)}</svg>
    <div><h3>By new MRR</h3><ol>${each(byMoney, (s) => row(s, money(s.newMrr)))}</ol></div>
  </div>
</section>`;
};

/* ---------- what customers share ---------- */

const map = () => {
  const cell = 5;
  const dots = landDots().map(([c, r]) => `M${c * cell + 2.5} ${r * cell + 2.5}h0`).join("");
  const most = Math.max(...COUNTRIES.map((c) => c.newMrr));
  const spots = each(COUNTRIES, (c) => {
    const [lat, lon] = countryPoint(c.code)!;
    return `<circle cx="${(((lon + 180) / STEP) * cell).toFixed(1)}" cy="${(((TOP - lat) / STEP) * cell).toFixed(1)}" r="${(5 + 15 * Math.sqrt(c.newMrr / most)).toFixed(1)}"/>`;
  });
  return `<svg class="map" viewBox="0 0 ${(360 / STEP) * cell} ${ROWS * cell}" aria-hidden="true"><path d="${dots}"/>${spots}</svg>`;
};

const bento = () => {
  const topPage = Math.max(...PAGES.map((p) => p.newMrr));
  const topDevice = Math.max(...DEVICES.map((d) => d.newMrr));
  return `
<section aria-labelledby="bento-title">
  <div class="head">
    <h2 id="bento-title">Find what your customers have in common</h2>
    <p>When you know where paying customers live and what they read first, it's easier to decide what to make more of. Press any row in the app and everything else filters to match.</p>
  </div>
  <div class="bento">
    <div class="tile countries">
      <h3>Countries</h3>
      ${map()}
      <ul class="rows">${each(COUNTRIES, (c) => `<li>${`<span class="with">${flag(c.code)}${c.name}</span>`}<span class="n muted">${count(c.visitors)} visitors</span><b class="n">${money(c.newMrr)}</b></li>`)}</ul>
    </div>
    <div class="tile worth">
      <h3>New MRR per visitor</h3>
      <p class="huge">$${(TOTAL.newMrr / TOTAL.visitors).toFixed(2)}</p>
      <p>A quick way to judge a channel before you spend more on it.</p>
      <div class="art" data-figure="phosphor"></div>
    </div>
    <div class="tile">
      <h3>First pages</h3>
      <ul class="rows bars">${each(PAGES, (p) => `<li>${bar(p.newMrr / topPage)}<span>${p.path}</span><b class="n">${money(p.newMrr)}</b></li>`)}</ul>
    </div>
    <div class="tile">
      <h3>Devices</h3>
      <ul class="rows bars">${each(DEVICES, (d) => `<li>${bar(d.newMrr / topDevice)}<span class="with">${icon(d.icon, 18)}${d.name}</span><b class="n">${money(d.newMrr)}</b></li>`)}</ul>
    </div>
    <div class="tile">
      <h3>30-day goal</h3>
      <p class="goal"><b>${money(TOTAL.newMrr)}</b> of ${money(GOAL)}</p>
      <div class="track"><i style="width:${((TOTAL.newMrr / GOAL) * 100).toFixed(1)}%"></i></div>
      <p class="muted">${money(GOAL - TOTAL.newMrr)} to go. A goal gives your team one number to aim for.</p>
    </div>
  </div>
</section>`;
};

/* ---------- setup, rules, data ---------- */

const BUILDERS = [["wordpress", "WordPress"], ["webflow", "Webflow"], ["framer", "Framer"], ["shopify", "Shopify"], ["nextjs", "Next.js"], ["html", "Any HTML"]] as const;
const setup = () => `
<section id="setup" aria-labelledby="setup-title">
  <div class="head">
    <h2 id="setup-title">Set it up in three steps</h2>
    <p>PulseARR walks you through each one and tells you when it's working, so you're never left guessing.</p>
  </div>
  <ol class="steps">
    <li><div class="art" data-figure="terminal"></div><h3>1. Paste one script</h3><p>Copy it into your website once. There's a short guide for each of these, so you'll know where it goes.</p><ul class="builders">${each(BUILDERS, ([l, n]) => `<li>${logo(l)}${n}</li>`)}</ul></li>
    <li><div class="art" data-figure="plug"></div><h3>2. Connect Stripe</h3><p>Approve read-only access on Stripe's own page. PulseARR brings in your billing history, and it can't move money or change anything.</p></li>
    <li><div class="art" data-figure="riffle"></div><h3>3. Add names</h3><p>Add one line to your code when someone signs in, and made-up names turn into real ones. This step is optional, so feel free to come back to it.</p><code>pulsearr("identify", { email })</code></li>
  </ol>
</section>`;

const rules = () => `
<section class="rules" id="count" aria-labelledby="rules-title">
  <div class="rules-head">
    <h2 id="rules-title">Numbers you can check by hand</h2>
    <p>Tools often count MRR in different ways, which makes it hard to know which one to trust. Here's how we handle the tricky parts. We test these rules on a set of difficult billing cases before every release.</p>
    <div class="art" data-figure="drawer"></div>
  </div>
  <ul class="ledger">${each(RULES, (r) => `<li><div><h3>${r.what}</h3><p>${r.how}</p></div><p class="sum"><span>${r.from}</span><b>${r.to} MRR</b></p></li>`)}</ul>
</section>`;

const SAFE = [
  { icon: "eye", title: "Read-only access to Stripe", text: "PulseARR can look at your billing. It has no way to move money or change anything." },
  { icon: "credit-card", title: "No card numbers", text: "They stay with Stripe and never reach us." },
  { icon: "map-pin-off", title: "No visitor addresses", text: "A visitor's IP address tells us their country, and then we let it go. We never store it." },
  { icon: "cookie", title: "Waits for a yes", text: "If you ask visitors for consent first, the script can hold off until they agree." },
  { icon: "trash", title: "Easy to delete", text: "Remove one visitor or your whole workspace whenever you like, and the data goes with it." },
];
const safe = () => `
<section class="safe" aria-labelledby="safe-title">
  <div class="safe-art"><div class="art" data-figure="vault"></div></div>
  <div>
    <h2 id="safe-title">Careful with your data and your visitors</h2>
    <ul>${each(SAFE, (s) => `<li>${icon(s.icon, 22)}<div><h3>${s.title}</h3><p>${s.text}</p></div></li>`)}</ul>
  </div>
</section>`;

/* ---------- pricing, questions, the end ---------- */

const INCLUDED = ["Visitors, channels and campaigns", "Journeys from first visit to payment", "MRR, churn and customer value", "The live feed", "30-day goals", "Invites for your team"];
const pricing = () => `
<section id="pricing" aria-labelledby="pricing-title">
  <div class="head">
    <h2 id="pricing-title">Free until you pass $20K in MRR</h2>
    <p>Every plan has everything in the app. The price follows your MRR, so it only goes up as you grow.</p>
    <div class="billing" role="group" aria-label="How you pay"><button type="button" data-bill="month" aria-pressed="true">Monthly</button><button type="button" data-bill="year" aria-pressed="false">Yearly, 20% off</button></div>
  </div>
  <ul class="plans">${each(PLANS, (p) => `<li><h3>${p.name}</h3><p class="price"><b data-month="$${p.month}" data-year="$${yearly(p.month)}">$${p.month}</b> a month</p><p class="muted">${p.range}</p></li>`)}</ul>
  <ul class="included">${each(INCLUDED, (t) => `<li>${icon("check", 18)}${t}</li>`)}</ul>
  <p class="go"><a class="button big" href="#start">Join the beta</a></p>
</section>`;

const FAQ = [
  { q: "How is this different from Google Analytics?", a: "Google Analytics is free for most teams, and it's very good at measuring traffic and Google Ads. PulseARR starts from the payment. It matches each Stripe customer to their first visit, so you can compare channels by the monthly revenue they bring. Many teams will want both, and they run side by side without trouble." },
  { q: "How do you know which visitor became a customer?", a: "There are two ways. Your checkout can pass along the visitor's ID, which is the surest match. If it doesn't, PulseARR looks for a signed-in visitor with the same email as the Stripe customer. It never guesses from names or company websites, and each customer's page tells you how they were matched." },
  { q: `Who is ${alias(PEOPLE[0]!.id)}?`, a: "Someone who hasn't signed in yet. Each new visitor gets a made-up name and an animal's face, picked at random, so you can follow one person's visits in a long list. PulseARR doesn't try to find out who they really are." },
  { q: "What will I see on the first day?", a: "Your Stripe history comes in first, so MRR and churn are there from the start. Visits are counted from the moment you add the script. Customers who joined before that show up under Unknown, because we didn't see where they came from." },
  { q: "Does the script slow my website down?", a: "It's about 3 KB, which is tiny next to a single photo, and your page doesn't wait for it to load." },
  { q: "Does it use cookies?", a: "Yes, a few on your own domain, so it can recognize someone who comes back. If your visitors need to agree first, the script can wait for their answer." },
  { q: "Do I need Stripe?", a: "For the revenue side, yes. Stripe is the only billing service we connect to today. You can still count visitors without it." },
];
const faq = () => `
<section class="faq" aria-labelledby="faq-title">
  <div><h2 id="faq-title">Questions you might have</h2><div class="art" data-figure="query"></div></div>
  <div>${each(FAQ, (f) => `<details><summary>${f.q}${icon("plus", 20)}</summary><p>${f.a}</p></details>`)}</div>
</section>`;

const FRIENDS = ["5b19c3e0-7a42-4d6f-8e15-20f3a9c7d481", "e2740fb6-1c8d-4a93-b7f0-9ad5631e8c2b", "38fa6d91-e05b-4c27-9d84-b16e7f20c5ad", "c6d18e25-4f93-4b0a-a26c-75e09db3f814"];
const end = () => `
<section class="end" id="start" aria-labelledby="end-title">
  <div class="friends left" aria-hidden="true">${each(FRIENDS.slice(0, 2), (id) => `<span>${face(id, 72)}${alias(id)}</span>`)}</div>
  <div class="end-main">
    <svg class="la" id="otto" viewBox="40 34 320 288" width="240" height="216" aria-hidden="true"></svg>
    <h2 id="end-title">Meet your next customer</h2>
    <p>PulseARR is in private beta, and we'd love to have you. Leave your work email and we'll write when your spot opens. It's free up to $20K in MRR, and you don't need a card.</p>
    <form id="join" novalidate>
      <label for="email">Work email</label>
      <div><input id="email" name="email" type="email" autocomplete="email" placeholder="you@company.com" aria-describedby="join-note" required><button class="button" type="submit">Join the beta</button></div>
      <p id="join-note" role="status"></p>
    </form>
  </div>
  <div class="friends right" aria-hidden="true">${each(FRIENDS.slice(2), (id) => `<span>${face(id, 72)}${alias(id)}</span>`)}</div>
</section>`;

const NAMES = [["google", "Google"], ["chatgpt", "ChatGPT"], ["perplexity", "Perplexity"], ["x", "X"], ["reddit", "Reddit"], ["linkedin", "LinkedIn"], ["youtube", "YouTube"], ["product-hunt", "Product Hunt"]] as const;
const LINKS = [["#features", "Features"], ["#setup", "Setup"], ["#count", "How we count"], ["#pricing", "Pricing"]] as const;
export const WORDS = ["channels", "campaigns", "pages", "countries"];

export const page = (parts: { css: string; js: string }) => `<!doctype html>
<!-- Built from homepage/ by \`npm run homepage\`. Change it there. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${TITLE}</title>
<meta name="description" content="${ABOUT}">
<link rel="canonical" href="https://pulsearr.com/">
<meta property="og:type" content="website">
<meta property="og:url" content="https://pulsearr.com/">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${ABOUT}">
<meta name="theme-color" content="#ffffff">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%230943b0'/%3E%3Cpath d='M4 15.5H8.7L11.3 5.5l2.3 8 1.8-2.7H20' fill='none' stroke='%23fff' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E">
<style>${parts.css}</style>
</head>
<body>
<a class="skip" href="#main">Skip to the page</a>
<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="#top" aria-label="PulseARR, back to the top">${mark(28)}<span>PulseARR</span></a>
    <nav class="links" aria-label="Main">${each(LINKS, ([h, t]) => `<a href="${h}">${t}</a>`)}</nav>
    <a class="login" href="${APP}/">Log in</a>
    <a class="button" href="#start">Join the beta</a>
    <button type="button" class="burger" id="burger" aria-expanded="false" aria-controls="menu" aria-label="Menu"><span class="is-off">${icon("menu", 22)}</span><span class="is-on">${icon("x", 22)}</span></button>
  </div>
  <nav class="menu" id="menu" aria-label="Menu" hidden>${each([...LINKS, [`${APP}/demo`, "Live demo"], [`${APP}/`, "Log in"]] as const, ([h, t]) => `<a href="${h}">${t}</a>`)}</nav>
</header>
<main id="main">
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-text">
    <h1 id="hero-title"><span class="sr">See which channels bring in paying customers</span><span aria-hidden="true">See which <span class="word" id="word">${each(WORDS, (w, i) => `<span${i ? "" : ' class="on"'}>${w}</span>`)}</span><br>bring in paying customers</span></h1>
    <p class="lead">PulseARR is a Google Analytics alternative for SaaS. Connect Stripe to see the new revenue behind your traffic.</p>
    <div class="cta"><a class="button big" href="#start">Join the beta</a>${more(`${APP}/demo`, "Open the live demo")}</div>
    <p class="you" id="you" hidden><span id="you-face"></span><span>Hi, <b id="you-name"></b>. That's how you'd show up in PulseARR.</span></p>
  </div>
  <div class="scenes" aria-hidden="true">
    <svg class="la scene in" id="scene-in" viewBox="0 0 400 560"></svg>
    <svg class="la scene out" id="scene-out" viewBox="0 0 400 560"></svg>
  </div>
</section>
<div class="wrap">
${panel()}
<section class="names" aria-label="Where visits come from"><p>PulseARR tells you when a visit came from places like these</p><ul>${each(NAMES, ([l, n]) => `<li>${logo(l)}${n}</li>`)}</ul></section>
${story()}
${ranks()}
${bento()}
${setup()}
${rules()}
${safe()}
${pricing()}
${faq()}
</div>
${end()}
</main>
<footer class="foot"><div class="wrap">
  <a class="brand" href="#top" aria-label="PulseARR, back to the top">${mark(24)}<span>PulseARR</span></a>
  <nav aria-label="Footer">${each([...LINKS, [`${APP}/demo`, "Live demo"], [`${APP}/`, "Log in"]] as const, ([h, t]) => `<a href="${h}">${t}</a>`)}</nav>
  <p>© 2026 PulseARR. The numbers and people on this page are made up. Logos belong to their owners, and showing one doesn't mean that company works with us.</p>
</div></footer>
<script>${parts.js}</script>
</body>
</html>
`;
