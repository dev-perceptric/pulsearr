// Acme's story (docs/demo.md): every visit and every Stripe object in the public demo, worked out from the moment it's
// asked for and nothing else. The same moment always gives the same story, so a job that runs twice, or again after
// stopping halfway, ends with the same rows. Everything later than that moment is left out.
//
// Visits are fixed to their calendar day: yesterday's visitors are the same people tomorrow. Customers are fixed to
// how long ago they paid, so the last 30 days always tell the same story. Every person and company is invented, and
// every email ends in .example, a name that can never belong to anyone.

import { createHash } from "node:crypto";
import { DEMO } from "../../src/lib/demo.ts";
import type { Channel } from "../../src/lib/visits.ts";

type Obj = Record<string, unknown>;
const DAY = 86_400;
/** Days of visits, today included: enough for the last 90 days, and for the last 30 next to the 30 before. */
export const VISIT_DAYS = 90;
export const LAUNCH_DAYS_AGO = 12;
const REVENUE_DAYS = 365;

// ---------- chance that never changes ----------

const md5 = (s: string) => createHash("md5").update(s).digest("hex");
export const demoId = (s: string) => {
  const h = md5(`acme:${s}`);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

/** Numbers from 0 to 1 that depend only on `seed` (mulberry32). */
export function chance(seed: string): () => number {
  let a = parseInt(md5(seed).slice(0, 8), 16);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Weighted<T> = readonly (readonly [T, number])[];
function pick<T>(r: number, list: Weighted<T>): T {
  let left = r * list.reduce((a, [, w]) => a + w, 0);
  for (const [v, w] of list) if ((left -= w) < 0) return v;
  return list[list.length - 1]![0];
}

// ---------- the website ----------

const COMPARE = "/compare/acme-vs-spreadsheets";
const BLOG = ["/blog/plan-a-week-in-ten-minutes", "/blog/fewer-no-shows", "/blog/shift-swaps"] as const;
const ELSEWHERE: Weighted<string> = [["/pricing", 30], ["/features", 26], ["/", 14], [COMPARE, 7], ["/customers", 9], [BLOG[0], 7], [BLOG[1], 4], ["/help", 3]];

type Origin = { source: string; channel: Channel; medium?: string; campaign?: string; weight: number; phone: number; landings: Weighted<string> };
const from = {
  chatgpt: { source: "ChatGPT", channel: "AI search", weight: 57, phone: 0.24, landings: [[COMPARE, 45], ["/", 20], ["/pricing", 15], ["/features", 10], [BLOG[1], 10]] },
  google: { source: "Google", channel: "Organic search", weight: 352, phone: 0.36, landings: [["/", 34], [COMPARE, 14], [BLOG[0], 17], [BLOG[1], 13], [BLOG[2], 9], ["/features", 8], ["/pricing", 5]] },
  direct: { source: "Direct", channel: "Direct", weight: 188, phone: 0.3, landings: [["/", 79], ["/pricing", 11], ["/features", 6], ["/help", 4]] },
  x: { source: "X", channel: "Social", weight: 193, phone: 0.68, landings: [["/", 61], [BLOG[0], 29], ["/pricing", 10]] },
  linkedin: { source: "LinkedIn", channel: "Social", weight: 50, phone: 0.52, landings: [["/", 60], [BLOG[1], 28], ["/customers", 12]] },
  reddit: { source: "Reddit", channel: "Social", weight: 44, phone: 0.55, landings: [[BLOG[2], 48], ["/", 46], [COMPARE, 6]] },
  email: { source: "Acme Weekly", channel: "Email", medium: "email", campaign: "acme-weekly", weight: 39, phone: 0.48, landings: [[BLOG[0], 52], ["/features", 30], ["/pricing", 18]] },
  ads: { source: "Facebook", channel: "Paid", medium: "cpc", campaign: "winter-teams", weight: 42, phone: 0.78, landings: [["/", 70], ["/pricing", 30]] },
  perplexity: { source: "Perplexity", channel: "AI search", weight: 12, phone: 0.22, landings: [[COMPARE, 46], ["/features", 30], ["/", 24]] },
  bing: { source: "Bing", channel: "Organic search", weight: 16, phone: 0.12, landings: [["/", 62], [COMPARE, 14], [BLOG[0], 24]] },
  partner: { source: "shopfloorweekly.example", channel: "Referral", weight: 9, phone: 0.3, landings: [["/", 70], ["/customers", 30]] },
  hunt: { source: "Product Hunt", channel: "Referral", weight: 0, phone: 0.31, landings: [["/", 100]] },
} satisfies Record<string, Origin>;
type From = keyof typeof from;
const EVERYDAY = (Object.keys(from) as From[]).map((k) => [k, from[k].weight] as const);

const COUNTRIES: Weighted<string> = [["US", 38], ["GB", 10], ["DE", 8], ["CA", 7], ["IN", 6], ["FR", 5], ["AU", 5], ["NL", 4], ["BR", 4], ["ES", 3], ["SE", 2], ["PL", 2], ["SG", 2], ["JP", 2], ["MX", 2]];
const COMPUTERS: Weighted<[string, string]> = [[["Chrome", "Windows"], 34], [["Chrome", "macOS"], 27], [["Safari", "macOS"], 17], [["Edge", "Windows"], 12], [["Firefox", "Windows"], 6], [["Chrome", "Linux"], 4]];
const PHONES: Weighted<[string, string]> = [[["Safari", "iOS"], 54], [["Chrome", "Android"], 36], [["Samsung Internet", "Android"], 6], [["Chrome", "iOS"], 4]];
const SPOKEN: Record<string, string> = { DE: "de", FR: "fr", NL: "nl", BR: "pt", ES: "es", SE: "sv", PL: "pl", JP: "ja", MX: "es" };
// Hours of the day in UTC, busiest while Europe's afternoon meets America's morning.
const HOURS: Weighted<number> = [2, 2, 2, 2, 2, 3, 4, 6, 8, 9, 10, 10, 11, 13, 15, 15, 14, 13, 11, 9, 8, 6, 5, 3].map((w, h) => [h, w] as const);

const FIRST = ["Maya", "Oren", "Priya", "Tomas", "Lena", "Kofi", "Ines", "Dario", "Hana", "Felix", "Noor", "Jonah", "Sofia", "Emeka", "Greta", "Ravi", "Clara", "Mateo", "Yuki", "Anders", "Leila", "Marcus", "Nina", "Idris", "Paula", "Theo", "Amara", "Viktor", "Rosa", "Callum", "Zara", "Bruno", "Elif", "Simon", "Wanda", "Hugo", "Tessa"];
const LAST = ["Okafor", "Lindqvist", "Moreau", "Castellan", "Brandt", "Achterberg", "Sorel", "Vantongeren", "Ishikura", "Halloran", "Petrossi", "Dunmore", "Kaplanski", "Ferreiro", "Osei", "Whitlock", "Nakagomi", "Ravenscar", "Tolliver", "Bergström", "Quintero", "Eastwick", "Marchetti", "Oyelaran", "Fairbourne", "Szabados", "Kessling", "Abernath", "Villaroel"];
const TRADE = ["Harbor", "Juniper", "Copper", "Maple", "Northside", "Lantern", "Willow", "Granite", "Meadow", "Beacon", "Cedar", "Orchard", "Driftwood", "Saffron", "Foxglove", "Kettle", "Bramble", "Tideway", "Hazel"];
const SHOP = ["Bakery", "Fitness", "Dental", "Coffee", "Clinic", "Salon", "Climbing", "Garage", "Kitchen", "Florist", "Vets", "Studio", "Hotel"];
const plain = (s: string) => s.normalize("NFD").replace(/[^A-Za-z]/g, "").toLowerCase();
/** Person `n`: 37 first names, 29 last names, 19 and 13 for the company. No two share an email for a very long time. */
function person(n: number) {
  const [first, last, company] = [FIRST[n % 37]!, LAST[(n * 7 + 3) % 29]!, `${TRADE[(n * 5 + 1) % 19]!} ${SHOP[(n * 3 + 2) % 13]!}`];
  return { name: `${first} ${last}`, email: `${plain(first)}.${plain(last)}@${plain(company)}.example`, company };
}

// ---------- what comes out ----------

export type Visitor = {
  id: string; vid: string; person_id: string | null; first_seen: number; last_seen: number; sessions: number; pageviews: number;
  first_channel: string; first_source: string; first_medium: string | null; first_campaign: string | null; first_landing: string;
  last_channel: string; last_source: string; last_campaign: string | null; device: string; browser: string; os: string; country: string | null; language: string;
};
export type Person = { id: string; user_id: string; email: string; name: string; traits: Record<string, string>; first_seen: number; last_seen: number };
export type VisitEvent = { visitor_id: string; eid: string; sid: string; at: number; kind: "pageview" | "goal" | "identify" | "link"; name: string | null; path: string; source: string | null; props: Record<string, string>; seconds: number | null };
export type StripeEvent = { id: string; type: string; created: number; object_id: string; customer_id: string; changed: string[] };
export type Story = {
  visitors: Visitor[]; people: Person[]; events: VisitEvent[]; days: { visitor_id: string; day: string }[];
  products: Obj[]; prices: Obj[]; customers: Obj[]; subscriptions: Obj[]; invoices: Obj[]; charges: Obj[]; refunds: Obj[]; stripeEvents: StripeEvent[];
};

type Step = { kind: "pageview" | "goal" | "identify"; path: string; name?: string; props?: Record<string, string> };
type Visit = { at: number; from: From; steps: Step[] };
type Who = { name: string; email: string; company: string; plan?: string };
type Browser = { device: string; browser: string; os: string; country: string | null; language: string };

function browserOf(r: () => number, phone: number): Browser {
  const [a, b, c] = [r(), r(), r()];
  const device = a < phone ? "Phone" : a > 0.965 ? "Tablet" : "Computer";
  const [browser, os] = device === "Computer" ? pick(b, COMPUTERS) : device === "Phone" ? pick(b, PHONES) : (["Safari", "iOS"] as const);
  const country = c > 0.98 ? null : pick(c / 0.98, COUNTRIES);
  return { device, browser, os, country, language: SPOKEN[country ?? ""] ?? "en" };
}

/** Where each page's link to another website goes, and how many in a hundred use it. */
const LINKS: Record<string, [string, number]> = { "/": ["video.example/acme-tour", 4], "/pricing": ["calendar.example/acme/demo", 7], [COMPARE]: ["reviews.example/acme", 11], "/customers": ["foxglovebakery.example/story", 5], "/help": ["status.example/acme", 12] };
/** How long each page takes to read, beside an average one. */
const READ: Record<string, number> = { "/": 0.5, "/signup": 0.4, "/customers": 0.8, "/help": 1.3, [COMPARE]: 1.8 };

const SIGNUP: Step[] = [{ kind: "pageview", path: "/signup" }, { kind: "goal", path: "/signup", name: "signup" }, { kind: "pageview", path: "/welcome" }, { kind: "identify", path: "/welcome" }];

const daytime = (r: () => number) => 9 * 3600 + Math.floor(r() * 9 * 3600);

/** One browser and its visits, as the collector would have kept them, up to `now`. Nothing when it hasn't come yet. */
function keep(out: Story, now: number, key: string, b: Browser, visits: Visit[], who?: Who) {
  const id = demoId(`visitor:${key}`);
  let v: Visitor | null = null;
  let p: Person | null = null;
  let e = 0;
  visits.forEach((visit, i) => {
    let last: VisitEvent | null = null;
    const o: Origin = from[visit.from];
    const sid = demoId(`visit:${key}:${i}`);
    let at = visit.at;
    visit.steps.forEach((s, j) => {
      const n = e++;
      if (j) at += 8 + (parseInt(md5(`${key}:${n}`).slice(0, 4), 16) % 95);
      if (at > now) return;
      const start = j === 0;
      if (!v) {
        v = {
          id, vid: demoId(`browser:${key}`), person_id: null, first_seen: at, last_seen: at, sessions: 0, pageviews: 0,
          first_channel: o.channel, first_source: o.source, first_medium: o.medium ?? null, first_campaign: o.campaign ?? null, first_landing: s.path,
          last_channel: o.channel, last_source: o.source, last_campaign: o.campaign ?? null, ...b,
        };
        out.visitors.push(v);
      }
      if (start) {
        v.sessions++;
        if (o.channel !== "Direct") [v.last_channel, v.last_source, v.last_campaign] = [o.channel, o.source, o.campaign ?? null];
        const day = new Date(at * 1000).toISOString().slice(0, 10);
        if (out.days.at(-1)?.visitor_id !== id || out.days.at(-1)!.day !== day) out.days.push({ visitor_id: id, day });
      }
      if (s.kind === "pageview") v.pageviews++;
      v.last_seen = at;
      if (s.kind === "identify" && who) {
        p = { id: demoId(`person:${key}`), user_id: `user_${md5(key).slice(0, 8)}`, email: who.email, name: who.name, traits: { company: who.company }, first_seen: at, last_seen: at };
        v.person_id = p.id;
        out.people.push(p);
      }
      if (p) p.last_seen = at;
      // On screen for as long as it takes to read, and never past the next step.
      if (last) last.seconds = Math.min(last.seconds!, at - last.at);
      const stay = Math.round((6 + (parseInt(md5(`${key}:${n}`).slice(4, 8), 16) % 110)) * (READ[s.path] ?? (s.path.startsWith("/blog/") ? 2.4 : 1)));
      const event: VisitEvent = { visitor_id: id, eid: demoId(`event:${key}:${n}`), sid, at, kind: s.kind, name: s.name ?? null, path: s.path, source: start ? o.source : null, props: s.props ?? {}, seconds: s.kind === "pageview" ? Math.min(stay, now - at) : null };
      out.events.push(event);
      last = s.kind === "pageview" ? event : null;
      const [to, share] = LINKS[s.path] ?? ["", 0];
      if (last && at + 5 <= now && parseInt(md5(`${key}:${n}`).slice(8, 12), 16) % 100 < share) {
        out.events.push({ ...event, eid: demoId(`link:${key}:${n}`), at: at + 5, kind: "link", source: null, props: { to }, seconds: null });
        v.last_seen = at + 5;
        if (p) p.last_seen = at + 5;
      }
    });
  });
}

const pages = (r: () => number, landing: string): Step[] => {
  const steps: Step[] = [{ kind: "pageview", path: landing }];
  const more = pick(r(), [[0, 45], [1, 27], [2, 16], [3, 8], [4, 4]] as const);
  for (let i = 0; i < more; i++) {
    const path = pick(r(), ELSEWHERE);
    if (path !== steps.at(-1)!.path) steps.push({ kind: "pageview", path });
  }
  return steps;
};

/** Someone who looks around, comes back now and then, and sometimes signs up (as person `who`) without paying. */
function looker(out: Story, now: number, key: string, day: number, origin: From | null, who: number) {
  const r = chance(key);
  const f = origin ?? pick(r(), EVERYDAY);
  const o: Origin = from[f];
  const b = browserOf(r, o.phone);
  const at = (d: number) => d + pick(r(), HOURS) * 3600 + Math.floor(r() * 3600);
  const visits: Visit[] = [{ at: at(day), from: f, steps: pages(r, pick(r(), o.landings)) }];
  const back = pick(r(), [[0, 82], [1, 14], [2, 4]] as const);
  let d = day;
  for (let i = 0; i < back; i++) {
    d += DAY * (1 + Math.floor(r() * r() * 13));
    const again: From = r() < 0.62 ? "direct" : r() < 0.5 ? "google" : f;
    visits.push({ at: at(d), from: again, steps: pages(r, r() < 0.6 ? "/" : "/pricing") });
  }
  const signs = r() < (o.channel === "AI search" ? 0.075 : o.channel === "Social" ? 0.016 : 0.032);
  if (signs) visits.at(-1)!.steps.push({ kind: "pageview", path: "/pricing" }, ...SIGNUP);
  keep(out, now, key, b, visits, signs ? person(who) : undefined);
}

// ---------- the customers ----------

const PLANS = { starter: { name: "Starter", cents: 4900 }, growth: { name: "Growth", cents: 9900 }, scale: { name: "Scale", cents: 19900 } } as const;
type Plan = keyof typeof PLANS;
const RANK: Plan[] = ["starter", "growth", "scale"];

/** Customers of the last 30 days: where they came from, the page they landed on and what they pay. 62 in all. */
const NEW: [From, string, Plan, number][] = [
  ["chatgpt", COMPARE, "scale", 4], ["chatgpt", COMPARE, "growth", 1], ["chatgpt", "/pricing", "growth", 1], ["chatgpt", COMPARE, "starter", 2], ["chatgpt", "/", "starter", 2],
  ["google", COMPARE, "scale", 1], ["google", COMPARE, "growth", 3], ["google", COMPARE, "starter", 2], ["google", BLOG[0], "growth", 2], ["google", "/", "starter", 4], ["google", BLOG[1], "starter", 3],
  ["direct", "/", "starter", 5], ["direct", "/", "growth", 2], ["direct", "/pricing", "growth", 1], ["direct", "/pricing", "starter", 1],
  ["x", "/", "starter", 3], ["x", BLOG[0], "starter", 3],
  ["email", BLOG[0], "starter", 2], ["email", "/features", "growth", 2],
  ["perplexity", COMPARE, "scale", 1], ["perplexity", "/features", "growth", 1],
  ["linkedin", BLOG[1], "growth", 1], ["linkedin", "/customers", "starter", 1],
  ["reddit", BLOG[2], "starter", 2], ["ads", "/pricing", "growth", 1], ["ads", "/", "starter", 1], ["partner", "/", "starter", 1],
];
/** Launch visitors who paid, by days ago: the first ones the day after. */
const HUNTERS: [number, Plan][] = [[11, "starter"], [11, "growth"], [11, "starter"], [11, "starter"], [10, "starter"], [10, "starter"], [8, "starter"], [5, "starter"]];

type Spec = { n: number; daysAgo: number; second: number; plan: Plan; origin: From; landing: string; lead: number; own?: Partial<Change> };
type Change = { up: number; down: number; quit: number; feedback: string; comment: string | null };

function specs(): Spec[] {
  const out: Spec[] = [];
  const add = (s: Omit<Spec, "n" | "second"> & { second?: number }) => {
    const n = out.length;
    out.push({ n, second: (8 + Math.floor(chance(`hour:${n}`)() * 13)) * 3600 + Math.floor(chance(`second:${n}`)() * 3600), ...s });
  };
  // The one the docs walk through: a ChatGPT answer, a look at pricing, a sign-up, and $99 a month on the third visit.
  add({ daysAgo: 1, second: 15 * 3600 + 24 * 60, plan: "growth", origin: "chatgpt", landing: COMPARE, lead: 4 });
  const mix = NEW.flatMap(([origin, landing, plan, count]) => Array.from({ length: count }, () => ({ origin, landing, plan })));
  const shuffled = (list: typeof mix, seed: string) => list.map((x, i) => ({ x, k: md5(`${seed}:${i}`) })).sort((a, b) => (a.k < b.k ? -1 : 1)).map(({ x }) => x);
  shuffled(mix, "now").forEach((x, i) => add({ ...x, daysAgo: Math.floor((i * 30) / mix.length), lead: pick(chance(`lead:${i}`)(), [[0, 30], [1, 18], [3, 20], [6, 18], [11, 14]] as const) }));
  for (const [daysAgo, plan] of HUNTERS) add({ daysAgo, plan, origin: "hunt", landing: "/", lead: LAUNCH_DAYS_AGO - daysAgo });
  // Before that: fewer customers, and fewer of them from AI answers.
  const earlier = mix.filter((x, i) => x.origin !== "chatgpt" || i % 2 === 0);
  shuffled(earlier, "one").slice(0, 45).forEach((x, i) => add({ ...x, daysAgo: 30 + Math.floor((i * 30) / 45), lead: pick(chance(`lead1:${i}`)(), [[0, 34], [2, 30], [5, 22], [9, 14]] as const) }));
  shuffled(earlier, "two").slice(0, 38).forEach((x, i) => add({ ...x, daysAgo: 60 + Math.floor((i * 29) / 38), lead: Math.min(pick(chance(`lead2:${i}`)(), [[0, 40], [2, 40], [6, 20]] as const), 29 - Math.floor((i * 29) / 38)) }));
  // Older than the visits: Stripe knows them, the website doesn't.
  for (let i = 0; i < 190; i++) add({ ...shuffled(earlier, "old")[i % earlier.length]!, daysAgo: VISIT_DAYS + 1 + Math.floor((REVENUE_DAYS - VISIT_DAYS - 1) * (i / 190) ** 1.35), lead: 0 });
  return out;
}

const WHY: [string, string | null][] = [
  ["too_expensive", "We went back to one location and don't need it for now."], ["unused", null], ["missing_features", "We need payroll export."], ["switched_service", null],
  ["too_expensive", null], ["customer_service", "Took a while to hear back."], ["unused", "The season ended. We'll be back in spring."], ["other", null],
];

const addMonths = (t: number, k: number) => {
  const d = new Date(t * 1000);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k + 1, 0)).getUTCDate();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + k, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()) / 1000;
};

const pad = (n: number) => String(n).padStart(4, "0");
const productOf = (p: Plan): Obj => ({ id: `prod_Acme${PLANS[p].name}`, object: "product", active: true, name: PLANS[p].name, created: 0, metadata: {} });
const priceOf = (p: Plan): Obj => ({
  id: `price_Acme${PLANS[p].name}`, object: "price", active: true, billing_scheme: "per_unit", created: 0, currency: DEMO.currency, nickname: PLANS[p].name, product: `prod_Acme${PLANS[p].name}`,
  recurring: { interval: "month", interval_count: 1, usage_type: "licensed" }, tiers_mode: null, transform_quantity: null, type: "recurring", unit_amount: PLANS[p].cents, unit_amount_decimal: String(PLANS[p].cents), metadata: {},
});

function customer(out: Story, now: number, s: Spec, today: number) {
  const paidAt = today - s.daysAgo * DAY + s.second;
  const who = { ...person(s.n), plan: PLANS[s.plan].name };
  const tracked = s.daysAgo < VISIT_DAYS;
  const key = `customer:${s.n}`;
  if (tracked) {
    const r = chance(key);
    const ready = paidAt - 210;
    // The first look `lead` days before, a second visit to sign up, and the one that pays.
    const first: Visit = { at: s.lead ? today - (s.daysAgo + s.lead) * DAY + daytime(r) : paidAt - 5400 - Math.floor(r() * 3600), from: s.origin, steps: [{ kind: "pageview", path: s.landing }, { kind: "pageview", path: s.landing === "/pricing" ? "/features" : "/pricing" }] };
    const visits = [first];
    if (s.lead > 1) visits.push({ at: today - (s.daysAgo + Math.ceil(s.lead / 2)) * DAY + daytime(r), from: "direct", steps: [{ kind: "pageview", path: "/pricing" }, ...SIGNUP] });
    else first.steps.push(...SIGNUP);
    visits.push({ at: ready, from: "direct", steps: [{ kind: "pageview", path: "/pricing" }, { kind: "goal", path: "/checkout", name: "checkout_started", props: { plan: PLANS[s.plan].name } }] });
    keep(out, now, key, browserOf(r, from[s.origin].phone * 0.5), visits, who);
  }
  if (paidAt > now) return;

  const cus = `cus_Acme${pad(s.n)}`;
  const meta: Record<string, string> = tracked ? { pulsearr_visitor_id: demoId(`browser:${key}`) } : {};
  out.customers.push({ id: cus, object: "customer", created: paidAt - 5, currency: DEMO.currency, deleted: false, email: who.email, name: who.name, metadata: meta, discount: null });
  const luck = chance(`luck:${s.n}`);

  const run = (nth: number, start: number, first: Plan): { quitAt: number | null } => {
    const id = `${pad(s.n)}${nth ? "B" : "A"}`;
    const sub = `sub_Acme${id}`;
    const item = `si_Acme${id}`;
    let plan = first;
    let ended: { at: number; asked: number; why: [string, string | null] } | null = null;
    let k = 0;
    const line = (inv: string, j: number, p: Plan, amount: number, a: number, b: number, proration: boolean): Obj => ({
      id: `il_${inv.slice(3)}x${j}`, object: "line_item", amount, currency: DEMO.currency, description: `${proration ? (amount < 0 ? "Unused time on " : "Remaining time on ") : "1 × "}${PLANS[p].name}`,
      discount_amounts: [], discounts: [], period: { start: a, end: b }, price: priceOf(p), proration, quantity: 1, subscription: sub, subscription_item: item, type: proration ? "invoiceitem" : "subscription",
    });
    const bill = (n: string, at: number, reason: string, lines: (inv: string) => Obj[]) => {
      const inv = `in_Acme${id}${n}`;
      const total = lines(inv).reduce((a, l) => a + (l.amount as number), 0);
      const card = (c: string, t: number, ok: boolean) =>
        out.charges.push({
          id: `ch_Acme${id}${n}${c}`, object: "charge", amount: total, amount_refunded: 0, captured: ok, created: t, currency: DEMO.currency, customer: cus, failure_code: ok ? null : "card_declined",
          failure_message: ok ? null : "Your card was declined.", invoice: inv, paid: ok, payment_intent: `pi_Acme${id}${n}`, refunded: false, status: ok ? "succeeded" : "failed",
        });
      // One renewal in thirty is declined first and goes through two days later.
      const declined = reason === "subscription_cycle" && luck() < 0.033;
      const paid = declined ? at + 2 * DAY : at + 2;
      if (declined) card("F", at + 2, false);
      const settled = paid <= now;
      if (settled) card("S", paid, true);
      if (settled && !declined && reason === "subscription_cycle" && luck() < 0.012 && paid + 2 * DAY <= now) {
        const c = out.charges.at(-1)!;
        Object.assign(c, { amount_refunded: total, refunded: true });
        out.refunds.push({ id: `re_Acme${id}${n}`, object: "refund", amount: total, charge: c.id, created: paid + 2 * DAY, currency: DEMO.currency, reason: "requested_by_customer", status: "succeeded" });
      }
      out.invoices.push({
        id: inv, object: "invoice", amount_due: total, amount_paid: settled ? total : 0, amount_remaining: settled ? 0 : total, billing_reason: reason, collection_method: "charge_automatically", created: at, currency: DEMO.currency,
        customer: cus, discount: null, discounts: [], due_date: null, lines: { object: "list", data: lines(inv), has_more: false }, status: settled ? "paid" : "open",
        status_transitions: { finalized_at: at, marked_uncollectible_at: null, paid_at: settled ? paid : null, voided_at: null }, subscription: sub, subtotal: total, total,
      });
    };
    const changed = (n: string, at: number) => out.stripeEvents.push({ id: `evt_Acme${id}${n}`, type: "customer.subscription.updated", created: at, object_id: sub, customer_id: cus, changed: ["items", "plan"] });

    for (; ; k++) {
      const a = addMonths(start, k);
      const b = addMonths(start, k + 1);
      if (a > now) break;
      const now0 = plan;
      bill(`M${k}`, a, k ? "subscription_cycle" : "subscription_create", (inv) => [line(inv, 0, now0, PLANS[now0].cents, a, b, false)]);
      const [roll, when, reason] = [luck(), luck(), luck()];
      const mid = a + Math.floor((0.2 + when * 0.6) * (b - a));
      const rank = RANK.indexOf(plan);
      if (roll < 0.032) {
        // Asked to cancel, and kept until the month they paid for ran out.
        if (mid <= now) ended = { at: b, asked: mid, why: WHY[Math.floor(reason * WHY.length)]! };
        if (ended) break;
      } else if (roll < 0.064 && rank < 2 && mid <= now) {
        const old = plan;
        plan = RANK[rank + 1]!;
        const next = plan;
        const part = (b - mid) / (b - a);
        bill(`U${k}`, mid, "subscription_update", (inv) => [line(inv, 0, old, -Math.round(PLANS[old].cents * part), mid, b, true), line(inv, 1, next, Math.round(PLANS[next].cents * part), mid, b, true)]);
        changed(`U${k}`, mid);
      } else if (roll < 0.076 && rank > 0 && mid <= now) {
        plan = RANK[rank - 1]!;
        changed(`D${k}`, mid);
      }
    }
    const gone = ended !== null && ended.at <= now;
    const period = addMonths(start, Math.max(0, gone || ended ? k : k - 1));
    out.subscriptions.push({
      id: sub, object: "subscription", billing_cycle_anchor: start, cancel_at: ended && !gone ? ended.at : null, cancel_at_period_end: ended !== null && !gone, canceled_at: ended?.asked ?? null,
      cancellation_details: { comment: ended?.why[1] ?? null, feedback: ended?.why[0] ?? null, reason: ended ? "cancellation_requested" : null }, collection_method: "charge_automatically", created: start, currency: DEMO.currency,
      current_period_start: period, current_period_end: addMonths(start, Math.max(0, gone || ended ? k : k - 1) + 1), customer: cus, discount: null, discounts: [], ended_at: gone ? ended!.at : null,
      items: { object: "list", data: [{ id: item, object: "subscription_item", created: start, price: priceOf(plan), quantity: 1, subscription: sub }], has_more: false },
      metadata: meta, pause_collection: null, start_date: start, status: gone ? "canceled" : "active", trial_end: null, trial_start: null,
    });
    return { quitAt: gone ? ended!.at : null };
  };
  const { quitAt } = run(0, paidAt, s.plan);
  // One in five who leave comes back after a while.
  const [again, wait] = [luck(), luck()];
  if (quitAt && again < 0.2) {
    const at = quitAt + Math.floor((18 + wait * 40) * DAY);
    if (at <= now) run(1, at, s.plan);
  }
}

/** Everything up to `now`. */
export function demoStory(now: Date): Story {
  const t = Math.floor(now.getTime() / 1000);
  const today = Math.floor(t / DAY) * DAY;
  const out: Story = { visitors: [], people: [], events: [], days: [], products: RANK.map(productOf), prices: RANK.map(priceOf), customers: [], subscriptions: [], invoices: [], charges: [], refunds: [], stripeEvents: [] };
  for (const s of specs()) customer(out, t, s, today);
  // Who's who when they sign up: customers have the first thousand numbers, each day of the calendar its own two thousand
  // (120 days pass before they come round again), and the launch the ones after those.
  let hunter = 245_000;
  for (let ago = VISIT_DAYS - 1; ago >= 0; ago--) {
    const day = today - ago * DAY;
    const date = new Date(day * 1000).toISOString().slice(0, 10);
    const weekday = new Date(day * 1000).getUTCDay();
    const n = Math.round((374 - ago * 1.05) * (weekday === 0 || weekday === 6 ? 0.62 : 1.15) * (0.92 + chance(`busy:${date}`)() * 0.16));
    for (let i = 0; i < n; i++) looker(out, t, `${date}:${i}`, day, null, 1000 + ((day / DAY) % 120) * 2000 + i);
    // The launch: a day at the top of the page, then a tail.
    const since = LAUNCH_DAYS_AGO - ago;
    const hunters = since < 0 ? 0 : ([1040, 290, 96, 41, 18][since] ?? 5);
    for (let i = 0; i < hunters; i++) looker(out, t, `hunt:${since}:${i}`, day, "hunt", hunter++);
  }
  return out;
}
