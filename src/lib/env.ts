// Settings from the environment, read when asked (never at import), trimmed, so a pasted value with a stray space
// or line break still works. setupReport() says which are present, never what they are.

export const ENV_NAMES = [
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "DATABASE_URL",
  "SECRETS_KEY",
  "CLARITIA_API_KEY",
  "CLARITIA_WEBHOOK_SECRET",
  "SEND_EMAIL_HOOK_SECRET",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "ANTHROPIC_API_KEY",
  "APP_URL",
  "SITE_ORIGINS",
  "NEXT_PUBLIC_POSTHOG_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_APP_CLIENT_ID",
  "STRIPE_APP_TEST_LINK",
  "STRIPE_CONNECT_WEBHOOK_SECRET",
  "STRIPE_BILLING_SECRET_KEY",
  "STRIPE_BILLING_WEBHOOK_SECRET",
  "COMPANIES",
  "MOLTSETS_API_KEY",
  "COLLECT_MORE",
] as const;

export type EnvName = (typeof ENV_NAMES)[number];

/** The value, trimmed, or "" when it isn't set. */
export const envVar = (name: EnvName | string): string => process.env[name]?.trim() ?? "";

export const isProduction = () => process.env.NODE_ENV === "production";

const noTrailingSlash = (s: string) => s.replace(/\/+$/, "");

export const supabaseUrl = () => noTrailingSlash(envVar("SUPABASE_URL"));
export const supabasePublishableKey = () => envVar("SUPABASE_PUBLISHABLE_KEY");
export const supabaseSecretKey = () => envVar("SUPABASE_SECRET_KEY");
export const databaseUrl = () => envVar("DATABASE_URL");
export const secretsKey = () => envVar("SECRETS_KEY");
/** Our key at Claritia, our own email service. deploy/emails.sh makes it, with the two secrets below. */
export const claritiaApiKey = () => envVar("CLARITIA_API_KEY");
export const claritiaUrl = () => noTrailingSlash(envVar("CLARITIA_URL")) || "https://app.tryclaritia.com";
/** Signs what Claritia tells /api/email/events about emails that didn't arrive. */
export const claritiaWebhookSecret = () => envVar("CLARITIA_WEBHOOK_SECRET");
/** Signs what GoTrue asks /api/email/signin to send (v1,whsec_...). The sign-in stack has the same one. */
export const emailHookSecret = () => envVar("SEND_EMAIL_HOOK_SECRET");
/** Used only while there's no Claritia key. */
export const resendApiKey = () => envVar("RESEND_API_KEY");
export const emailFrom = () => envVar("EMAIL_FROM") || "Pulse at PulseARR <pulse@pulsearr.com>";
export const anthropicApiKey = () => envVar("ANTHROPIC_API_KEY");
/** The app's own address, like https://app.pulsearr.com, without a trailing slash. */
export const appUrl = () => noTrailingSlash(envVar("APP_URL")) || (isProduction() ? "https://app.pulsearr.com" : "http://localhost:3000");
/** Websites allowed to post to the public API (the waitlist form), as origins like https://pulsearr.com. */
export const siteOrigins = (): string[] =>
  envVar("SITE_ORIGINS")
    .split(/[\s,]+/)
    .map((o) => noTrailingSlash(o.trim()))
    .filter(Boolean);
export const posthogKey = () => envVar("NEXT_PUBLIC_POSTHOG_KEY");
/** The platform's Stripe secret key: trades install codes for tokens and refreshes them (web app and worker). */
export const stripeSecretKey = () => envVar("STRIPE_SECRET_KEY");
/** The PulseARR Stripe App's client id (ca_...), for the install page. */
export const stripeAppClientId = () => envVar("STRIPE_APP_CLIENT_ID");
/** The external test channel link id (chnlink_...) used until Stripe publishes the app. Empty means the public link. */
export const stripeAppTestLink = () => envVar("STRIPE_APP_TEST_LINK");
/** The signing secret of the Connect webhook at /api/stripe/webhook (whsec_...). */
export const stripeWebhookSecret = () => envVar("STRIPE_CONNECT_WEBHOOK_SECRET");

/** The key of the Stripe account PulseARR charges its own customers on. Another account than STRIPE_SECRET_KEY's. */
export const billingKey = () => envVar("STRIPE_BILLING_SECRET_KEY");
/** The signing secret of that account's webhook at /api/billing/webhook (whsec_...). */
export const billingWebhookSecret = () => envVar("STRIPE_BILLING_WEBHOOK_SECRET");
/** Plans and limits start once both are set. Until then every workspace has everything (docs/plans.md). */
export const billingOn = () => billingKey() !== "" && billingWebhookSecret() !== "";
export const moltsetsKey = () => envVar("MOLTSETS_API_KEY");
/** Whether to keep what the privacy policy of February 2027 adds: time on page, language and links that lead off the site.
 *  COLLECT_MORE=on, once its 30 days' notice is over (docs/analytics-plan.md, release 1). */
export const collectMore = () => envVar("COLLECT_MORE").toLowerCase() === "on";
/** Whether this server names companies at all: the key, and COMPANIES=on said on purpose (docs/plans.md, before it's on). */
export const companiesReady = () => envVar("COMPANIES").toLowerCase() === "on" && moltsetsKey() !== "";

/** Which settings are present. Booleans only: safe to show on /api/health/setup. */
export function setupReport(): Record<EnvName, boolean> {
  return Object.fromEntries(ENV_NAMES.map((n) => [n, envVar(n) !== ""])) as Record<EnvName, boolean>;
}
