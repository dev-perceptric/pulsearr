// The emails GoTrue asks for: sign-in codes, new accounts, invites and email changes. GoTrue calls
// src/app/api/email/signin with what to send (its Send Email hook), and this fills PulseARR's templates
// (public/email-templates, the same files GoTrue fetched when it sent them itself) and sends them through sendEmail.
import { createHmac, timingSafeEqual } from "node:crypto";
import { EmailError, esc, sendEmail, type Email, type SendDeps } from "./email.ts";

type HookPayload = {
  user: { email: string; new_email?: string };
  email_data: { email_action_type: string; token?: string; token_hash?: string; token_new?: string; token_hash_new?: string; redirect_to?: string };
};
export type TemplateName = "magic-link" | "confirmation" | "invite" | "email-change";
export type HookDeps = {
  /** SEND_EMAIL_HOOK_SECRET, v1,whsec_<base64>. */
  secret: string;
  supabaseUrl: string;
  appUrl: string;
  template: (name: TemplateName) => Promise<string>;
  send?: SendDeps;
  /** In seconds; tests pin it. */
  now?: number;
};

/** How far the time on a call may be from now, in seconds. */
const WINDOW_S = 300;
// GoTrue gives up after 5 seconds, so one quick try is all there's time for. The person can ask for another code.
const TIMEOUT_MS = 4_000;

const SUBJECT: Record<TemplateName, string> = {
  "magic-link": "Your PulseARR sign-in code",
  confirmation: "Your PulseARR sign-in code",
  invite: "You're invited to PulseARR",
  "email-change": "Confirm your new email for PulseARR",
};
const KIND: Record<string, TemplateName> = { magiclink: "magic-link", recovery: "magic-link", signup: "confirmation", invite: "invite", email_change: "email-change" };

/** Standard Webhooks (standardwebhooks.com): HMAC-SHA256 of "id.time.body", made within five minutes. */
export function signedByGoTrue(headers: Headers, body: string, secret: string, now = Date.now() / 1000): boolean {
  const key = secret.replace(/^v1,/, "").replace(/^whsec_/, "");
  const [id, t, sigs] = ["webhook-id", "webhook-timestamp", "webhook-signature"].map((h) => headers.get(h));
  if (!key || !id || !t || !sigs || !/^\d+$/.test(t) || Math.abs(now - Number(t)) > WINDOW_S) return false;
  const want = createHmac("sha256", Buffer.from(key, "base64")).update(`${id}.${t}.${body}`).digest();
  return sigs.split(" ").some((part) => {
    const got = Buffer.from(/^v1,(.+)$/.exec(part)?.[1] ?? "", "base64");
    return got.length === want.length && timingSafeEqual(got, want);
  });
}

type Fill = { Token: string; ConfirmationURL: string; Email: string; NewEmail: string };

/** A template with its {{ .Name }} places filled, safe for HTML. */
export const fill = (html: string, values: Fill) => html.replace(/\{\{\s*\.(\w+)\s*\}\}/g, (_, k: string) => esc(values[k as keyof Fill] ?? ""));

const plain = (name: TemplateName, v: Fill) =>
  ({
    "magic-link": ["Your sign-in code", "", v.Token, "", "Type it on the sign-in screen, or open this link. Both work once and expire in 1 hour.", v.ConfirmationURL, "", `You got this email because someone used ${v.Email} to sign in to PulseARR. If it wasn't you, you can ignore it.`],
    confirmation: ["Your sign-in code", "", v.Token, "", "Type it on the sign-in screen, or open this link. Both work once and expire in 1 hour.", v.ConfirmationURL, "", `You got this email because someone used ${v.Email} to make a PulseARR account. If it wasn't you, you can ignore it.`],
    invite: ["You're invited to PulseARR", "", `Your team uses PulseARR for MRR, churn and failed payments. Accept to sign in as ${v.Email} and join them.`, v.ConfirmationURL, "", "If you weren't expecting this email, you can ignore it."],
    "email-change": ["Confirm your new email", "", `You asked to change the email on your PulseARR account from ${v.Email} to ${v.NewEmail}. The link works once and expires in 1 hour.`, v.ConfirmationURL, "", "If it wasn't you, you can ignore this email and nothing changes."],
  })[name].join("\n");

/** What one call sends: usually one email, two when both addresses confirm a change. */
export async function signinEmails(p: HookPayload, d: Pick<HookDeps, "supabaseUrl" | "appUrl" | "template">): Promise<Email[]> {
  const { user, email_data: e } = p;
  const name = KIND[e.email_action_type];
  if (!name) return [];
  const html = await d.template(name);
  const make = (to: string, token = "", hash = ""): Email => {
    const q = new URLSearchParams({ token: hash, type: e.email_action_type, redirect_to: e.redirect_to || d.appUrl });
    const values: Fill = { Token: token, ConfirmationURL: `${d.supabaseUrl}/auth/v1/verify?${q}`, Email: user.email, NewEmail: user.new_email ?? "" };
    return { to, subject: SUBJECT[name], html: fill(html, values), text: plain(name, values), kind: "signin" };
  };
  if (name !== "email-change") return [make(user.email, e.token, e.token_hash)];
  // GoTrue's names are the other way round here: the _new pair is for the address the account has now.
  return [
    ...(e.token_hash_new ? [make(user.email, e.token_new, e.token_hash_new)] : []),
    ...(user.new_email && e.token_hash ? [make(user.new_email, e.token, e.token_hash)] : []),
  ];
}

export type HookAnswer = { status: number; body: Record<string, unknown> };
const no = (status: number, message: string): HookAnswer => ({ status, body: { error: { http_code: status, message } } });

export async function handleSigninHook(headers: Headers, body: string, d: HookDeps): Promise<HookAnswer> {
  if (!signedByGoTrue(headers, body, d.secret, d.now)) return no(401, "Bad or missing signature");
  let p: HookPayload;
  try {
    p = JSON.parse(body) as HookPayload;
  } catch {
    return no(400, "Bad body");
  }
  if (typeof p?.user?.email !== "string" || !p.user.email || typeof p.email_data?.email_action_type !== "string") return no(400, "Bad body");
  try {
    const emails = await signinEmails(p, d);
    if (!emails.length) console.error(`Sign-in email: nothing to send for "${p.email_data.email_action_type}"`);
    for (const [i, email] of emails.entries()) await sendEmail({ ...email, idempotencyKey: `signin:${headers.get("webhook-id")}:${i}` }, { ...d.send, retry: { tries: 1, timeoutMs: TIMEOUT_MS, ...d.send?.retry } });
  } catch (e) {
    console.error("Sign-in email not sent:", e instanceof Error ? e.message : e);
    return no(e instanceof EmailError && e.status === 429 ? 429 : 500, "The email couldn't be sent. Try again.");
  }
  return { status: 200, body: {} };
}
