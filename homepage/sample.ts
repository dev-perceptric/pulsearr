// The numbers on the homepage. They're the public demo's (app.pulsearr.com/demo), last read on December 22, 2026, and the
// page says they're sample data. tests/homepage.test.ts checks that they add up.

export const TOTAL = { visitors: 12545, customers: 61, newMrr: 4689 };
export const GOAL = 6000;

export type Source = { name: string; logo?: string; visitors: number; customers: number; newMrr: number };
/** The demo's sources with the most new MRR, and one row for the rest. */
export const SOURCES: Source[] = [
  { name: "ChatGPT", logo: "chatgpt", visitors: 607, customers: 11, newMrr: 1289 },
  { name: "Google", logo: "google", visitors: 3925, customers: 14, newMrr: 1036 },
  { name: "Direct", visitors: 2075, customers: 9, newMrr: 591 },
  { name: "Product Hunt", logo: "product-hunt", visitors: 1529, customers: 8, newMrr: 442 },
  { name: "Perplexity", logo: "perplexity", visitors: 142, customers: 2, newMrr: 298 },
  { name: "X", logo: "x", visitors: 2082, customers: 6, newMrr: 294 },
];

/** Five of them, for the picture of traffic beside revenue. */
export const RANKED = ["Google", "X", "Direct", "Product Hunt", "ChatGPT"].map((n) => SOURCES.find((s) => s.name === n)!);

export const COUNTRIES = [
  { code: "US", name: "United States", visitors: 4698, newMrr: 2221 },
  { code: "GB", name: "United Kingdom", visitors: 1217, newMrr: 690 },
  { code: "CA", name: "Canada", visitors: 845, newMrr: 396 },
  { code: "NL", name: "Netherlands", visitors: 493, newMrr: 347 },
  { code: "SG", name: "Singapore", visitors: 267, newMrr: 346 },
  { code: "DE", name: "Germany", visitors: 965, newMrr: 247 },
];

export const PAGES = [
  { path: "/compare/acme-vs-spreadsheets", visitors: 962, newMrr: 1786 },
  { path: "/", visitors: 6980, newMrr: 1424 },
  { path: "/blog/plan-a-week-in-ten-minutes", visitors: 1509, newMrr: 443 },
  { path: "/pricing", visitors: 937, newMrr: 346 },
];

export const DEVICES = [
  { name: "Computer", icon: "monitor", visitors: 6757, newMrr: 3207 },
  { name: "Phone", icon: "smartphone", visitors: 5359, newMrr: 1482 },
  { name: "Tablet", icon: "tablet", visitors: 429, newMrr: 0 },
] as const;

/** Revenue now, and what each of the last 13 weeks added and lost. */
export const REVENUE = { mrr: 24102, net: 9776, customers: 298, arpu: 81 };
export const WEEKS = {
  new: [840, 790, 988, 442, 592, 692, 688, 937, 688, 836, 790, 1634, 987],
  expansion: [50, 0, 0, 0, 100, 150, 0, 50, 0, 0, 100, 50, 50],
  reactivation: [0, 0, 0, 0, 0, 0, 0, 0, 0, 49, 0, 0, 49],
  contraction: [0, 0, -50, 0, -50, 0, 0, 0, -50, -50, -50, 0, -50],
  churn: [-148, -49, -197, 0, -49, -197, -197, -98, -49, -197, -49, -98, -148],
};
export const WEEK_LABELS = ["Sep 28", "Oct 19", "Nov 9", "Nov 30", "Dec 21"];

/** People on the site in the Visitors panel. The ids are made up, and the anonymous names come from them. */
export type Person = { id: string; known?: string; source: string; logo?: string; page: string; visits: number; seen: string; mrr?: number };
export const PEOPLE: Person[] = [
  { id: "71e3a94c-5d0b-4c11-8a2f-6b2f0c9d41aa", source: "Google", logo: "google", page: "/compare/acme-vs-spreadsheets", visits: 1, seen: "just now" },
  { id: "0c19b7e2-88a4-4f60-9b1e-5b7f3e0a1c2d", known: "Oren Petrossi", source: "Reddit", logo: "reddit", page: "/blog/shift-swaps", visits: 3, seen: "2 min ago", mrr: 49 },
  { id: "4be2c6d8-17f3-49a5-8c0d-e90a7b35f618", source: "ChatGPT", logo: "chatgpt", page: "/pricing", visits: 2, seen: "6 min ago" },
  { id: "9d5f01a7-2c64-4e8b-b3d9-13c8e7f6a052", source: "Product Hunt", logo: "product-hunt", page: "/", visits: 2, seen: "9 min ago" },
  { id: "a80d47f1-6b9e-4d22-9f57-c4e1b0862d93", known: "Kofi Halloran", source: "Perplexity", logo: "perplexity", page: "/features", visits: 4, seen: "14 min ago", mrr: 199 },
  { id: "27c6e5b9-d340-4718-a6ef-82f59d1b7c04", source: "X", logo: "x", page: "/blog/plan-a-week-in-ten-minutes", visits: 1, seen: "21 min ago" },
];

export type Moment = { icon: string; what: string; who: string; amount: string; when: string; from?: string; logo?: string; tone?: "money" | "bad" };
export const FEED: Moment[] = [
  { icon: "user-round-plus", what: "Started paying", who: "Oren Petrossi", amount: "$49.00", when: "2 minutes ago", from: "Reddit", logo: "reddit", tone: "money" },
  { icon: "user-round-plus", what: "Started paying", who: "Maya Castellan", amount: "$99.00", when: "1 hour ago", from: "ChatGPT", logo: "chatgpt", tone: "money" },
  { icon: "trending-up", what: "Upgrade", who: "Marcus Kessling", amount: "$50.00", when: "3 hours ago", from: "Google", logo: "google" },
  { icon: "triangle-exclamation-point", what: "Failed payment", who: "Callum Lindqvist", amount: "$49.00", when: "5 hours ago", from: "Direct" },
  { icon: "user-round-plus", what: "Started paying", who: "Kofi Halloran", amount: "$199.00", when: "yesterday", from: "Perplexity", logo: "perplexity", tone: "money" },
  { icon: "user-round-minus", what: "Canceled", who: "Felix Eastwick", amount: "−$49.00", when: "yesterday", from: "Google", logo: "google", tone: "bad" },
];

/** The customer in "Every customer starts as a visitor". */
export const STORY = { id: "c35a7d10-92be-4f0c-8d61-7e4b19a0f2c8", name: "Maya Castellan", email: "maya.castellan@juniperdental.example" };

/** Monthly prices by MRR. A year costs 20% less, shown per month to the nearest dollar. */
export const PLANS = [
  { name: "Free", month: 0, range: "Up to $20K MRR" },
  { name: "Starter", month: 29, range: "$20K to $50K MRR" },
  { name: "Growth", month: 79, range: "$50K to $250K MRR" },
  { name: "Scale", month: 199, range: "Over $250K MRR" },
];
export const yearly = (month: number) => Math.round(month * 0.8);

export const RULES = [
  { what: "Annual plans", how: "Count as one twelfth each month.", from: "$1,200 a year", to: "$100" },
  { what: "Coupons", how: "Lower MRR for as long as they last.", from: "$100 plan at 50% off", to: "$50" },
  { what: "Trials and one-time fees", how: "Count as zero, since they aren't money you can expect every month.", from: "$500 setup fee", to: "$0" },
  { what: "Weekly plans", how: "Count as 52 ÷ 12 weeks a month, because months aren't all four weeks long.", from: "$30 a week", to: "$130" },
  { what: "Late payments", how: "Stop counting once an invoice is more than 30 days past due, and count again when it's paid.", from: "Unpaid on day 31", to: "$0" },
  { what: "Other currencies", how: "Are turned into yours at that day's exchange rate.", from: "€92 at 1.087", to: "$100" },
];
