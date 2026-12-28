// The one place PulseARR sends email: Claritia, our own email service, or Resend while there's no CLARITIA_API_KEY.
// A hiccup is tried again, with an idempotency key so a retry never sends twice. Without either key it does nothing
// outside production (and says so in the log), and fails in production. Templates follow docs/brand.md section 16: navy header strip, one serif line, one button, plain
// text always included.

import { appUrl as defaultAppUrl, claritiaApiKey, claritiaUrl, emailFrom, isProduction, resendApiKey } from "./env.ts";
import { fmtDate, fmtMoney, fmtMoneyChange, fmtMoneySigned, fmtNum, fromMinor } from "./format.ts";
import { fetchWithRetry, type FetchRetryOptions } from "./retry.ts";

const RESEND = "https://api.resend.com/emails";

export type Email = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** The same key within 24 hours sends once. Use the record the email is about. */
  idempotencyKey?: string;
  from?: string;
  /** The name Claritia's Logs keep it under. Sign-in codes are "signin"; everything else is "product". */
  kind?: "signin" | "product";
};

export type SendResult = { id: string; skipped?: false } | { skipped: true };

/** The email was refused, or the service didn't answer. `retry` is false when trying again can't help (a bad address, a bad key). */
export class EmailError extends Error {
  status: number;
  retry: boolean;
  constructor(message: string, status: number, retry: boolean) {
    super(message);
    this.name = "EmailError";
    this.status = status;
    this.retry = retry;
  }
}

export type SendDeps = { fetch?: typeof fetch; apiKey?: string; claritiaKey?: string; retry?: Omit<FetchRetryOptions, "fetch"> };

/** Text made safe to put inside HTML. */
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendEmail(email: Email, deps: SendDeps = {}): Promise<SendResult> {
  const claritia = deps.claritiaKey ?? claritiaApiKey();
  if (claritia) return throughClaritia(email, claritia, deps);
  const key = deps.apiKey ?? resendApiKey();
  if (!key) {
    if (isProduction()) throw new EmailError("CLARITIA_API_KEY and RESEND_API_KEY are not set", 0, true);
    console.info(`Email skipped (no CLARITIA_API_KEY or RESEND_API_KEY): "${email.subject}" to ${[email.to].flat().join(", ")}`);
    return { skipped: true };
  }
  const headers: Record<string, string> = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  if (email.idempotencyKey) headers["Idempotency-Key"] = email.idempotencyKey.slice(0, 256);
  const body = JSON.stringify({
    from: email.from ?? emailFrom(),
    to: [email.to].flat(),
    subject: email.subject,
    html: email.html,
    text: email.text,
    ...(email.replyTo ? { reply_to: email.replyTo } : {}),
  });
  return { id: (await post("Resend", RESEND, headers, body, deps)).id ?? "" };
}

/** Claritia takes one address at a time. The address it comes from is set there (deploy/emails.sh); its name is ours. */
async function throughClaritia(email: Email, key: string, deps: SendDeps): Promise<SendResult> {
  const name = /^\s*"?([^"<]+?)"?\s*</.exec(email.from ?? emailFrom())?.[1];
  const people = [email.to].flat();
  let id = "";
  for (const to of people) {
    const once = email.idempotencyKey && (people.length > 1 ? `${email.idempotencyKey.slice(0, 100)}:${to}` : email.idempotencyKey).slice(0, 200);
    const body = JSON.stringify({
      email: email.kind ?? "product",
      ...(name ? { from_name: name } : {}),
      to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      // A sign-in code that comes twice is better than one that never does.
      ...(email.kind === "signin" ? { retry_unclear: true } : {}),
      ...(once ? { idempotency_key: once } : {}),
      ...(email.replyTo ? { reply_to: email.replyTo } : {}),
    });
    const sent = await post("Claritia", `${claritiaUrl()}/api/v1/emails/send`, { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body, deps);
    id = sent.id ?? "";
  }
  return { id };
}

type Answer = { id?: string; message?: string; name?: string; error?: { message?: string } | string };

async function post(service: string, url: string, headers: Record<string, string>, body: string, deps: SendDeps): Promise<Answer> {
  let res: Response;
  try {
    res = await fetchWithRetry(url, { method: "POST", headers, body }, { timeoutMs: 10_000, fetch: deps.fetch, ...deps.retry });
  } catch (e) {
    throw new EmailError(`${service} didn't answer: ${e instanceof Error ? e.message : String(e)}`, 0, true);
  }
  const data = (await res.json().catch(() => ({}))) as Answer;
  if (!res.ok) {
    // 409: the same email is still being sent.
    const busy = res.status === 429 || res.status === 408 || res.status === 409 || res.status >= 500;
    const said = data.message ?? (typeof data.error === "string" ? data.error : data.error?.message) ?? data.name ?? "no message";
    throw new EmailError(`${service} answered ${res.status}: ${said}`, res.status, busy);
  }
  return data;
}

// Brand colors (docs/brand-tokens.css). Email clients can't read CSS variables, so the values are written here.
const C = { navyDeep: "#000522", ink: "#0E0E0E", muted: "#5D6275", blue: "#131FA7", line: "#E4E6EE", white: "#FFFFFF" };
const SERIF = "Newsreader, 'Source Serif 4', Georgia, serif";
const SANS = "Inter, Arial, sans-serif";

/** A titled list of names and amounts, such as the week's changes. */
export type Part = { title: string; rows: [string, string][] };

/** The shared frame: navy header strip with the name, an eyebrow, one serif line, short lines, one button. */
export function layout(o: { eyebrow: string; title: string; lines: string[]; parts?: Part[]; button: { label: string; url: string }; footer?: string; footerLink?: { label: string; url: string } }): string {
  const lines = o.lines.map((l) => `<p style="margin:0 0 12px;font:400 15px/22px ${SANS};color:${C.ink}">${esc(l)}</p>`).join("");
  const cell = `padding:8px 0;border-top:1px solid ${C.line};font:400 15px/22px ${SANS};color:${C.ink};vertical-align:top`;
  const parts = (o.parts ?? [])
    .map(
      (p) => `<h2 style="margin:24px 0 8px;font:600 15px/22px ${SANS};color:${C.ink}">${esc(p.title)}</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${p.rows.map(([name, value]) => `<tr><td style="${cell};word-break:break-word">${esc(name)}</td><td align="right" style="${cell};padding-left:16px;white-space:nowrap">${esc(value)}</td></tr>`).join("")}</table>`,
    )
    .join("");
  const link = o.footerLink ? ` <a href="${esc(o.footerLink.url)}" style="color:${C.blue}">${esc(o.footerLink.label)}</a>` : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(o.title)}</title></head>
<body style="margin:0;padding:0;background:${C.white}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.white}"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
<tr><td style="background:${C.navyDeep};padding:20px 32px;font:500 20px/24px ${SERIF};color:${C.white}">PulseARR</td></tr>
<tr><td style="padding:32px 32px 8px">
<p style="margin:0 0 12px;font:500 11px/14px ${SANS};letter-spacing:.12em;text-transform:uppercase;color:${C.blue}">${esc(o.eyebrow)}</p>
<h1 style="margin:0 0 16px;font:500 28px/32px ${SERIF};color:${C.ink}">${esc(o.title)}</h1>
${lines}${parts}
<p style="margin:20px 0 24px"><a href="${esc(o.button.url)}" style="display:inline-block;background:${C.blue};color:${C.white};font:500 15px/20px ${SANS};padding:12px 20px;border-radius:8px;text-decoration:none">${esc(o.button.label)}</a></p>
</td></tr>
${o.footer ? `<tr><td style="padding:16px 32px 32px;border-top:1px solid ${C.line};font:400 12px/16px ${SANS};color:${C.muted}">${esc(o.footer)}${link}</td></tr>` : ""}
</table></td></tr></table>
</body></html>`;
}

/** The invite to join a workspace. The invitee joins by signing in with the address it was sent to. */
export function inviteEmail(o: { workspaceName: string; inviterEmail: string | null; appUrl?: string }): { subject: string; html: string; text: string } {
  const ws = o.workspaceName.trim() || "a workspace";
  const who = o.inviterEmail?.trim() || "Someone on your team";
  const url = `${(o.appUrl ?? defaultAppUrl()).replace(/\/+$/, "")}/signin`;
  const title = `Join ${ws} on PulseARR`;
  const lines = [`${who} invited you to the ${ws} workspace.`, "Sign in with this email address to join."];
  const footer = "If you weren't expecting this invite, you can ignore this email.";
  const button = { label: `Join ${ws}`, url };
  return {
    subject: title,
    html: layout({ eyebrow: "Team invite", title, lines, button, footer }),
    text: [title, "", ...lines, "", `${button.label}: ${url}`, "", footer].join("\n"),
  };
}

type Mail = { subject: string; html: string; text: string };
const mail = (eyebrow: string, title: string, lines: string[], button: { label: string; url: string }, footer?: string): Mail => ({
  subject: title,
  html: layout({ eyebrow, title, lines, button, footer }),
  text: [title, "", ...lines, "", `${button.label}: ${button.url}`, ...(footer ? ["", footer] : [])].join("\n"),
});
const linkTo = (path: string, url?: string) => `${(url ?? defaultAppUrl()).replace(/\/+$/, "")}${path}`;
const whole = (n: number) => n.toLocaleString("en-US");

export const PLAN_ABOUTS = ["events", "companies", "trial", "free-soon", "free-used"] as const;
export type PlanAbout = (typeof PLAN_ABOUTS)[number];

/** To owners and admins: this month's events passed the plan, its companies are used, the trial ends soon, or the free events are nearly or all used. */
export function planEmail(o: { about: PlanAbout; workspaceName: string; limit?: number; biggest?: boolean; endsAt?: string; appUrl?: string }): Mail {
  const ws = o.workspaceName.trim() || "Your workspace";
  const button = { label: "See your plan", url: linkTo("/settings/plan", o.appUrl) };
  if (o.about === "events") {
    return mail(
      "Your plan",
      `${ws} passed ${whole(o.limit!)} events this month`,
      [
        "We're still counting everything, so there's no gap in your data and nothing extra to pay.",
        o.biggest ? "You're on our biggest size, so write to hello@perceptric.com and we'll work out a plan that fits." : "When you're ready, you can move to the next size. If this was one busy month, you can also leave it as it is.",
      ],
      button,
    );
  }
  if (o.about === "companies") {
    return mail(
      "Your plan",
      `${ws} used its ${whole(o.limit!)} company names this month`,
      ["Companies you've already seen this month still show up when they come back. New ones start again on the 1st, or as soon as you move to a bigger size.", "Everything else keeps working as usual."],
      button,
    );
  }
  if (o.about === "free-soon") {
    return mail(
      "Your free plan",
      `${ws} is close to its ${whole(o.limit!)} free events`,
      ["An event is a page view, a goal or a sign-in. Pick a plan before they're used up and your screens stay open.", "If you'd rather wait, that's fine too. We'll keep counting visits, and your data stays where it is."],
      { label: "Pick a plan", url: button.url },
    );
  }
  if (o.about === "free-used") {
    return mail(
      "Your free plan",
      `${ws} used its ${whole(o.limit!)} free events`,
      ["Your screens are waiting for a plan now. We're still counting visits, so there's no gap in your data.", "Nothing is deleted. It will all be there when you pick a plan."],
      { label: "Pick a plan", url: button.url },
    );
  }
  const day = new Date(o.endsAt!).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
  return mail(
    "Your free trial",
    `Your PulseARR trial ends on ${day}`,
    ["Pick a plan before then and you'll carry on right where you are. You won't pay anything until the trial ends.", `If you don't, ${ws} keeps its data and we keep counting visits, so you can come back to it.`],
    { label: "Pick a plan", url: button.url },
  );
}

/** To someone watching a company: it's back, with what it read. */
export function companyEmail(o: { company: string; id: string; pages: { path: string; views: number }[]; workspaceName: string; appUrl?: string }): Mail {
  const read = o.pages.map((p) => (p.views > 1 ? `${p.path} (${p.views} times)` : p.path));
  return mail(
    "A company you're watching",
    `${o.company} is back on your website`,
    [`${read.length === 1 ? "They read one page:" : "They read:"}`, ...read],
    { label: `See ${o.company}`, url: linkTo(`/companies/${o.id}`, o.appUrl) },
    `You get this because you're watching ${o.company} in ${o.workspaceName}. You can stop on its page.`,
  );
}

/** What weekly_report() (029_check_and_report.sql) answers. Money is in the currency's minor units. */
export type WeeklyReport = {
  name: string;
  currency: string;
  mrr: number | null;
  mrr_before: number | null;
  /** Null when we don't have every visit of that week, which isn't the same as none. */
  visitors: number | null;
  visitors_before: number | null;
  moves: Partial<Record<"new" | "expansion" | "reactivation" | "contraction" | "churn", { amount: number; customers: number }>>;
  left: { name: string; amount: number }[];
  left_total: number;
  sources: { label: string | null; known: boolean; customers: number; new_mrr: number }[];
};

const MOVES = [
  ["new", "New customers"],
  ["expansion", "Upgrades"],
  ["reactivation", "Came back"],
  ["contraction", "Downgrades"],
  ["churn", "Canceled"],
] as const;
const people = (n: number) => `${fmtNum(n)} ${n === 1 ? "customer" : "customers"}`;
/** Sources named in the email. The rest are added up on one line. */
const SOURCES_SHOWN = 5;

/** Whether there's anything to tell: a team with no revenue and no changes gets no email. */
export const worthSending = (r: WeeklyReport) => Boolean(r.mrr || r.mrr_before || Object.keys(r.moves).length);

/** To each person in a workspace, on Monday: last week's MRR, what moved it, who left and where new customers came from. */
export function weeklyEmail(o: { report: WeeklyReport; from: string; to: string; appUrl?: string }): Mail {
  const r = o.report;
  const cur = r.currency.toUpperCase();
  const whole = (minor: number) => fmtMoney(fromMinor(minor, cur), cur);
  const change = (minor: number) => fmtMoneyChange(fromMinor(minor, cur), cur);
  const mrr = Number(r.mrr ?? 0);
  const diff = mrr - Number(r.mrr_before ?? 0);
  const ws = r.name.trim() || "Your workspace";
  const title = `MRR ${whole(mrr)}, ${diff ? `${diff > 0 ? "up" : "down"} ${whole(Math.abs(diff))}` : "no change"} last week`;

  const moved = MOVES.flatMap(([kind, label]): [string, string][] => {
    const m = r.moves[kind];
    return m ? [[`${label} (${fmtNum(m.customers)})`, change(Number(m.amount))]] : [];
  });
  const left = r.left.map((l): [string, string] => [l.name, fmtMoneySigned(fromMinor(Number(l.amount), cur), cur)]);
  if (r.left_total > r.left.length) left.push([`${fmtNum(r.left_total - r.left.length)} more`, ""]);
  // Without a website there's nothing to say about where they came from.
  const named = r.sources.some((x) => x.known) ? r.sources : [];
  const from = named.slice(0, SOURCES_SHOWN).map((x): [string, string] => [`${x.known ? (x.label ?? "Unknown") : "No visit seen"} (${people(x.customers)})`, change(Number(x.new_mrr))]);
  const rest = named.slice(SOURCES_SHOWN);
  if (rest.length) from.push([`Everything else (${people(rest.reduce((n, x) => n + x.customers, 0))})`, change(rest.reduce((n, x) => n + Number(x.new_mrr), 0))]);
  const parts: Part[] = [
    { title: "What moved it", rows: moved },
    { title: "Who left", rows: left },
    { title: "Where new customers came from", rows: from },
  ].filter((p) => p.rows.length);

  const lines = ["MRR is the money your subscriptions bring in each month."];
  if (!moved.length) lines.push("Nobody joined, left or changed plan.");
  if (r.visitors != null) lines.push(`${fmtNum(r.visitors)} ${r.visitors === 1 ? "person" : "people"} visited your website${r.visitors_before != null ? `, compared with ${fmtNum(r.visitors_before)} the week before` : ""}.`);
  const button = { label: "See the week", url: linkTo(`/revenue?range=custom&from=${o.from}&to=${o.to}`, o.appUrl) };
  const footer = `You get this every Monday because you're in ${ws} on PulseARR.`;
  const footerLink = { label: "Turn it off in your settings", url: linkTo("/settings/account", o.appUrl) };
  const eyebrow = `${ws}, ${fmtDate(o.from, { year: false })} to ${fmtDate(o.to, { year: false })}`;
  return {
    subject: title,
    html: layout({ eyebrow, title, lines, parts, button, footer, footerLink }),
    text: [eyebrow, "", title, "", ...lines, ...parts.flatMap((p) => ["", p.title, ...p.rows.map(([a, b]) => (b ? `${a}: ${b}` : a))]), "", `${button.label}: ${button.url}`, "", footer, `${footerLink.label}: ${footerLink.url}`].join("\n"),
  };
}
