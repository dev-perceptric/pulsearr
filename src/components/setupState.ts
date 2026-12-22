import { fmtNum, fromMinor, minorDigits } from "../lib/format.ts";
import { wholeMoney } from "./overviewState.ts";
import { importProgress, type Backfill, type Source } from "./sourceState.ts";
import type { Site } from "./visitorState.ts";

// What the setup pages decide (docs/m7-visitors.md section 10), without a browser: what's left to set up, which step an
// address opens, the goals to suggest and the emails in a box. Tested in tests/setup.test.ts.

export type SetupId = "name" | "stripe" | "site" | "goal" | "team";
export type SetupItem = {
  id: SetupId;
  /** What it does, also the words on its button. */
  label: string;
  href: string;
  state: "done" | "busy" | "todo" | "error" | "locked";
  /** Where it stands, or what it gives you. */
  text: string;
};

/** What a new workspace is called when the owner's email doesn't name a company (004_team.sql). */
export const UNNAMED = "My workspace";

const many = (n: number, one: string, more: string) => `${fmtNum(n)} ${n === 1 ? one : more}`;
const nameOf = (s: Source) => s.account_name ?? s.account_id;

export function setupItems(o: { name: string; sources: Source[]; sites: Site[]; goal: number | null; currency: string; members: number; invites: number }): SetupItem[] {
  const on = o.sources.filter((s) => s.status !== "disconnected");
  const busy = on.filter((s) => s.status === "importing" || s.status === "connecting");
  const broken = on.filter((s) => s.status === "error");
  const waiting = o.sites.filter((s) => !s.last_event_at);
  const heard = o.sites.length > waiting.length;
  return [
    { id: "name", label: "Name your workspace", href: "/setup/workspace", state: o.name.trim() && o.name !== UNNAMED ? "done" : "todo", text: o.name },
    {
      id: "stripe",
      label: "Connect Stripe",
      href: busy.length ? "/setup/stripe?step=import" : "/setup/stripe",
      ...(broken.length
        ? { state: "error" as const, text: `${broken.map(nameOf).join(", ")} stopped syncing` }
        : busy.length
          ? { state: "busy" as const, text: importProgress(busy[0]!.backfill).text || "Importing" }
          : on.length
            ? { state: "done" as const, text: on.map(nameOf).join(", ") }
            : { state: "todo" as const, text: "MRR, churn and customers" }),
    },
    {
      id: "site",
      label: "Add your website",
      href: !heard && waiting.length ? `/setup/website?step=visit&site=${waiting[0]!.id}` : "/setup/website",
      ...(heard
        ? { state: "done" as const, text: o.sites.map((s) => s.domain).join(", ") }
        : waiting.length
          ? { state: "busy" as const, text: `Waiting for the first visit on ${waiting[0]!.domain}` }
          : { state: "todo" as const, text: "Who visits, and where they come from" }),
    },
    // A goal is new MRR, so it needs Stripe's currency and numbers first.
    { id: "goal", label: "Set a goal", href: "/setup/goal", ...(o.goal ? { state: "done" as const, text: `${wholeMoney(o.goal, o.currency)} new MRR in 30 days` } : on.length ? { state: "todo" as const, text: "New MRR to reach in 30 days" } : { state: "locked" as const, text: "After you connect Stripe" }) },
    { id: "team", label: "Invite your team", href: "/setup/team", ...(o.members > 1 || o.invites ? { state: "done" as const, text: [many(o.members, "person", "people"), o.invites ? many(o.invites, "invite", "invites") : ""].filter(Boolean).join(", ") } : { state: "todo" as const, text: "Only you so far" }) },
  ];
}

/** The next thing worth doing after `now`: the first one still to do, or that needs a look. */
export const nextItem = (items: SetupItem[], now?: SetupId): SetupItem | null => items.find((i) => i.id !== now && (i.state === "todo" || i.state === "error")) ?? null;

// ---------- Stripe ----------

/** The step of the Stripe setup and the account it's about. Stripe sends people back with ?step=import. */
export function stripeStep(step: string | null, sources: Source[]): { at: "start" | "import" | "error" | "done"; source: Source | null } {
  const on = sources.filter((s) => s.status !== "disconnected");
  const busy = on.find((s) => s.status === "importing" || s.status === "connecting") ?? null;
  if (busy && step !== "start") return { at: "import", source: busy };
  if (step !== "import" || !on.length) return { at: "start", source: null };
  const last = [...on].sort((a, b) => Date.parse(b.created_at || "0") - Date.parse(a.created_at || "0"))[0]!;
  return { at: last.status === "error" ? "error" : "done", source: last };
}

const READS: [string, string][] = [["customers", "Customers"], ["products", "Products"], ["prices", "Prices"], ["coupons", "Coupons"], ["subscriptions", "Subscriptions"], ["invoices", "Invoices"], ["charges", "Charges"], ["refunds", "Refunds"]];
/** What the import reads, with how many so far, and how far it is from 0 to 1. */
export function importRows(b: Backfill): { rows: { key: string; label: string; count: number; done: boolean }[]; part: number } {
  const rows = READS.map(([key, label]) => ({ key, label, count: b[key]?.count ?? 0, done: b[key]?.done === true }));
  return { rows, part: rows.filter((r) => r.done).length / rows.length };
}

// ---------- Website ----------

export type SiteStep = "address" | "script" | "visit" | "people" | "done";
export const SITE_STEPS: SiteStep[] = ["address", "script", "visit", "people"];
/** The step of the website setup and the website it's about. Every step after the first needs one. */
export function siteStep(step: string | null, id: string | null, sites: Site[]): { at: SiteStep; site: Site | null } {
  const site = sites.find((s) => s.id === id) ?? null;
  const at = step === "done" || SITE_STEPS.includes(step as SiteStep) ? (step as SiteStep) : "address";
  return at === "address" || !site ? { at: "address", site: null } : { at, site };
}

/** Whether what's typed could be a website. The database has the last word (create_site). */
export const looksLikeSite = (text: string) => /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(text.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/[/:?#].*$/, ""));

/** Where the script goes, by what the website is built with. */
export const PLACES: { value: string; label: string; text: string }[] = [
  { value: "html", label: "HTML", text: "Paste it before </head> on every page." },
  { value: "next", label: "Next.js", text: "Put the import at the top of app/layout.tsx and the rest just before </body>." },
  { value: "wordpress", label: "WordPress", text: "Install the WPCode plugin, open Code Snippets, then Header & Footer, and paste it under Header." },
  { value: "webflow", label: "Webflow", text: "Open Site settings, then Custom code, and paste it under Head code. Webflow needs a paid plan for this. Publish the site." },
  { value: "framer", label: "Framer", text: "Open Site Settings, then Code, and add it to all pages, placed at the start of <head>. Publish the site." },
  { value: "shopify", label: "Shopify", text: "Open Online Store, press the three dots on your theme and choose Edit code. In theme.liquid, paste it before </head>." },
];

// ---------- Goal ----------

/** Three goals to pick from, in minor units: a quarter, a half and all of the last 30 days' new MRR on top of it,
 *  rounded up to an easy number. With nothing to go by, small, middle and large. */
export function suggestGoals(newMrr: number, currency: string): number[] {
  const unit = 10 ** minorDigits(currency.toUpperCase());
  const base = newMrr / unit;
  if (!(base > 0)) return [500, 1000, 5000].map((n) => n * unit);
  const out: number[] = [];
  for (const k of [1.25, 1.5, 2]) {
    const raw = base * k;
    const step = Math.max(1, 5 * 10 ** (Math.floor(Math.log10(raw)) - 1));
    let n = Math.ceil(raw / step - 1e-9) * step;
    while (out.length && n * unit <= out.at(-1)!) n += step;
    out.push(n * unit);
  }
  return out;
}
/** How much more than the last 30 days a goal is, as a ratio; null with nothing to compare with. */
export const goalOver = (goal: number, newMrr: number): number | null => (newMrr > 0 ? goal / newMrr - 1 : null);
/** How high the flag stands for a goal, 0 to 1. */
export const goalHeight = (goal: number | null, options: number[]) => (goal ? Math.min(1, Math.max(0.1, (goal / options.at(-1)!) * 0.8)) : 0);
export const plainAmount = (minor: number, currency: string) => String(fromMinor(minor, currency.toUpperCase()));

// ---------- Team ----------

const EMAIL = /^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/;
/** The emails in a box: one per line, or with commas, spaces or "Name <email>" between them. Each once, in lower case. */
export function parseEmails(text: string): { emails: string[]; bad: string[] } {
  const emails = new Set<string>();
  const bad = new Set<string>();
  for (const line of text.split(/[\n,;]+/)) {
    const named = /<([^<>]+)>/.exec(line)?.[1];
    for (const word of named ? [named.trim()] : line.trim().split(/\s+/)) {
      if (!word) continue;
      if (EMAIL.test(word) && word.length <= 254) emails.add(word.toLowerCase());
      else bad.add(word);
    }
  }
  return { emails: [...emails], bad: [...bad] };
}
