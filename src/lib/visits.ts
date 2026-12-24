// Where a visit came from, and reading one event from the website script (public/js/pulse.js). Pure, so the tests run
// it directly. The script already drops query strings except campaign tags; this checks again, because anyone can post
// to a public address.
import { z } from "zod";

export type Channel = "Direct" | "Organic search" | "AI search" | "Paid" | "Social" | "Email" | "Affiliate" | "Referral" | "Campaign";
export type Touch = { channel: Channel; source: string; medium: string | null; campaign: string | null; landing: string };

type Known = [name: string, channel: Channel, hosts: RegExp, tags?: string[]];
// First match wins, so the narrow hosts (gemini.google.com) come before the wide ones (google.*).
const KNOWN: Known[] = [
  ["ChatGPT", "AI search", /^(chatgpt\.com|chat\.openai\.com)$/, ["chatgpt", "openai"]],
  ["Perplexity", "AI search", /^(.+\.)?perplexity\.ai$/, ["perplexity"]],
  ["Gemini", "AI search", /^(gemini|bard)\.google\.com$/, ["gemini"]],
  ["Claude", "AI search", /^claude\.ai$/, ["claude"]],
  ["Copilot", "AI search", /^copilot\.(microsoft|cloud\.microsoft)(\.com)?$/, ["copilot"]],
  ["Grok", "AI search", /^(.+\.)?grok\.com$/, ["grok"]],
  ["DeepSeek", "AI search", /^chat\.deepseek\.com$/, ["deepseek"]],
  ["Gmail", "Email", /^(mail\.google\.com|com\.google\.android\.gm)$/, ["gmail"]],
  ["Outlook", "Email", /^outlook\.(live|office|office365)\.com$/, ["outlook"]],
  ["Google", "Organic search", /^(((www|m)\.)?google\.[a-z]{2,3}(\.[a-z]{2})?|com\.google\.android\.googlequicksearchbox)$/, ["google"]],
  ["Bing", "Organic search", /^((www|cn)\.)?bing\.com$/, ["bing"]],
  ["DuckDuckGo", "Organic search", /^((www|html)\.)?duckduckgo\.com$/, ["duckduckgo", "ddg"]],
  ["Yahoo", "Organic search", /^(.+\.)?search\.yahoo\.com$/, ["yahoo"]],
  ["Brave", "Organic search", /^search\.brave\.com$/, ["brave"]],
  ["Ecosia", "Organic search", /^(www\.)?ecosia\.org$/, ["ecosia"]],
  ["Yandex", "Organic search", /^(www\.)?(yandex\.[a-z.]+|ya\.ru)$/, ["yandex"]],
  ["Baidu", "Organic search", /^(www|m)\.baidu\.com$/, ["baidu"]],
  ["X", "Social", /^(t\.co|(.+\.)?(x|twitter)\.com|com\.twitter\.android)$/, ["x", "twitter"]],
  ["LinkedIn", "Social", /^((.+\.)?linkedin\.com|lnkd\.in|com\.linkedin\.android)$/, ["linkedin"]],
  ["Facebook", "Social", /^((.+\.)?facebook\.com|fb\.me)$/, ["facebook", "fb"]],
  ["Instagram", "Social", /^(.+\.)?instagram\.com$/, ["instagram", "ig"]],
  ["Threads", "Social", /^(.+\.)?threads\.(net|com)$/, ["threads"]],
  ["Reddit", "Social", /^((.+\.)?reddit\.com|com\.reddit\.frontpage)$/, ["reddit"]],
  ["YouTube", "Social", /^((.+\.)?youtube\.com|youtu\.be)$/, ["youtube", "yt"]],
  ["TikTok", "Social", /^(.+\.)?tiktok\.com$/, ["tiktok"]],
  ["Pinterest", "Social", /^(.+\.)?pinterest\.[a-z.]+$/, ["pinterest"]],
  ["Bluesky", "Social", /^(go\.)?bsky\.app$/, ["bluesky", "bsky"]],
  ["Hacker News", "Social", /^news\.ycombinator\.com$/, ["hackernews", "hn"]],
  ["Product Hunt", "Referral", /^(www\.)?producthunt\.com$/, ["producthunt"]],
  // From here on, and the ad networks, bots and in-app browsers below: from FounderData (THIRD_PARTY_NOTICES.md).
  ["Messenger", "Social", /^((.+\.)?messenger\.com|m\.me)$/, ["messenger"]],
  ["Mastodon", "Social", /^(.+\.)?mastodon\.(social|online)$/, ["mastodon"]],
  ["GitHub", "Referral", /^(www\.)?github\.com$/, ["github"]],
  ["Indie Hackers", "Referral", /^(www\.)?indiehackers\.com$/, ["indiehackers"]],
  ["Dev.to", "Referral", /^dev\.to$/, ["devto"]],
  ["Medium", "Referral", /^medium\.com$/, ["medium"]],
];

// Pages people pass through on the way back (paying, signing in). They didn't bring anyone.
const PASS_THROUGH = /^((checkout|billing|buy|invoice|pay|connect)\.stripe\.com|hooks\.stripe\.com|accounts\.google\.com|appleid\.apple\.com|login\.microsoftonline\.com|(.+\.)?paypal\.com)$/;
const PAID = /^(cp[acmv]|ppc|paid.*|display|banner|retargeting|remarketing|ads?)$/;
const CLICK_IDS: [string, string][] = [["gclid", "Google"], ["gbraid", "Google"], ["wbraid", "Google"], ["msclkid", "Bing"], ["ttclid", "TikTok"], ["twclid", "X"], ["li_fat_id", "LinkedIn"], ["rdt_cid", "Reddit"], ["ScCid", "Snapchat"], ["epik", "Pinterest"]];
/** Address parameters the script keeps; every other one is dropped in the visitor's browser. */
export const TAGS = ["utm_source", "utm_medium", "utm_campaign", "ref", "source", "via", ...CLICK_IDS.map(([k]) => k)];

const clean = (s: string | null | undefined, max: number) => (s ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
const bare = (host: string) => host.toLowerCase().replace(/^www\./, "");
const url = (s: string | null | undefined) => {
  try {
    return s ? new URL(s) : null;
  } catch {
    return null;
  }
};

/** Two addresses of one website: app.acme.com and acme.com. */
export function sameSite(a: string, b: string): boolean {
  const [x, y] = [bare(a), bare(b)];
  if (x === y || x.endsWith(`.${y}`) || y.endsWith(`.${x}`)) return true;
  const root = (h: string) => {
    const p = h.split(".");
    // acme.co.uk needs three parts; hosted names (acme.vercel.app) are each their own website.
    const n = /\.(co|com|net|org|ac|gov|edu)\.[a-z]{2}$|\.(vercel|netlify|web|pages|framer|github|lovable|replit|webflow)\.(app|dev|io)$/.test(h) ? 3 : 2;
    return p.length >= n ? p.slice(-n).join(".") : h;
  };
  return root(x) === root(y);
}

/** A path safe to keep: no query, and no email address or long token someone's app put in it. */
export function cleanPath(pathname: string): string {
  const p = pathname
    .split("/")
    .map((s) => (/@|%40/i.test(s) ? ":email" : /^[A-Za-z0-9_.=-]{32,}$/.test(s) && /\d/.test(s) && !/^[a-z0-9]+(-[a-z0-9]+){3,}$/.test(s) ? ":token" : /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s) ? ":id" : s))
    .join("/");
  return clean(p.length > 1 ? p.replace(/\/+$/, "") : p, 500) || "/";
}

/** Where a visit came from: its campaign tags first, then the page that linked to it. */
export function touchOf(landing: URL, referrer: string | null | undefined): Touch {
  const q = (k: string) => clean(landing.searchParams.get(k), 100) || null;
  const medium = q("utm_medium")?.toLowerCase() ?? null;
  const campaign = q("utm_campaign");
  const base = { medium, campaign, landing: cleanPath(landing.pathname) };

  const ref = url(referrer);
  const refHost = ref && !sameSite(ref.hostname, landing.hostname) && !PASS_THROUGH.test(ref.hostname) ? ref.hostname.toLowerCase() : null;
  const fromRef = refHost ? KNOWN.find(([, , hosts]) => hosts.test(refHost)) : undefined;

  const tag = q("utm_source") ?? q("ref") ?? q("source") ?? q("via");
  const tagKey = tag?.toLowerCase() ?? "";
  const fromTag = tag ? KNOWN.find(([, , hosts, tags]) => tags?.includes(tagKey.replace(/[\s_-]/g, "")) || hosts.test(tagKey)) : undefined;
  const click = CLICK_IDS.find(([k]) => landing.searchParams.get(k));

  const known = fromTag ?? (tag ? undefined : fromRef);
  const source = known?.[0] ?? tag ?? click?.[1] ?? (refHost ? bare(refHost) : null);
  if (click || (medium && PAID.test(medium))) return { channel: "Paid", source: source ?? "Paid", ...base };
  if (medium && /^(e-?mail|newsletter)$/.test(medium)) return { channel: "Email", source: source ?? "Email", ...base };
  if ((medium && /^(affiliates?|partner)$/.test(medium)) || (landing.searchParams.get("via") && !q("utm_source") && !fromTag)) return { channel: "Affiliate", source: source ?? "Affiliate", ...base };
  if (known) return { channel: known[1], source: known[0], ...base };
  if (medium && /^(social.*|sm)$/.test(medium)) return { channel: "Social", source: source ?? "Social", ...base };
  if (tag || medium || campaign) return { channel: /newsletter/.test(tagKey) ? "Email" : "Campaign", source: source ?? campaign ?? "Campaign", ...base };
  return refHost ? { channel: "Referral", source: bare(refHost), ...base } : { channel: "Direct", source: "Direct", ...base };
}

const BOT = /bot\b|crawl|spider|slurp|headless|phantom|selenium|puppeteer|playwright|lighthouse|pingdom|uptime|monitor|preview|facebookexternalhit|curl|wget|python|axios|node-fetch|go-http|okhttp|httpclient|java\/|embedly|whatsapp|bytespider|meta-external|chatgpt-user|claude-user|perplexity-user|vercel-/i;
export const isBot = (ua: string) => !ua || BOT.test(ua);

/** The first language a browser asks for, without its region: "pt" for "pt-BR,pt;q=0.9". */
export const languageOf = (accept: string | null): string | null => /^\s*([a-z]{2,3})(?=[-_,;\s]|$)/i.exec(accept ?? "")?.[1]!.toLowerCase() ?? null;

/** Device, browser and system from a user agent, in plain names. Null when it isn't clear. */
export function deviceOf(ua: string): { device: string; browser: string | null; os: string | null } {
  const pick = (list: [RegExp, string][]) => list.find(([re]) => re.test(ua))?.[1] ?? null;
  return {
    device: /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? "Tablet" : /Mobi|iPhone/i.test(ua) ? "Phone" : "Computer",
    browser: pick([[/Instagram/, "Instagram"], [/FBAN|FBAV|FB_IAB/, "Facebook"], [/Twitter/, "X"], [/LinkedInApp/, "LinkedIn"], [/musical_ly|Bytedance|TikTok/i, "TikTok"], [/Edg(e|A|iOS)?\//, "Edge"], [/OPR\/|Opera/, "Opera"], [/SamsungBrowser/, "Samsung Internet"], [/YaBrowser/, "Yandex"], [/Vivaldi/, "Vivaldi"], [/DuckDuckGo/, "DuckDuckGo"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]]),
    os: pick([[/iPhone|iPad/, "iOS"], [/Android/, "Android"], [/Windows/, "Windows"], [/CrOS/, "ChromeOS"], [/Mac OS X|Macintosh/, "macOS"], [/Linux/, "Linux"]]),
  };
}

const text = (max: number) => z.union([z.string(), z.number(), z.boolean()]).transform((v) => clean(String(v), max));
const Body = z.object({
  site: z.string().regex(/^pa_[0-9a-f]{32}$/),
  kind: z.enum(["pageview", "goal", "identify", "link"]),
  vid: z.uuid(),
  sid: z.uuid(),
  eid: z.uuid(),
  url: z.string().max(2000),
  landing: z.string().max(2000).nullish(),
  ref: z.string().max(2000).nullish(),
  name: z.string().regex(/^[a-z0-9_:-]{1,64}$/).nullish(),
  user_id: text(255).nullish(),
  email: text(254).nullish(),
  person: text(200).nullish(),
  props: z.record(z.string(), z.unknown()).nullish(),
  href: z.string().max(2000).nullish(),
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** At most 10 properties: short lowercase names, plain values up to 255 characters. The rest are dropped. */
export function cleanProps(props: Record<string, unknown> | null | undefined): Record<string, string> {
  const out: [string, string][] = [];
  for (const [k, v] of Object.entries(props ?? {})) {
    if (out.length === 10) break;
    if (/^[a-z0-9_-]{1,64}$/.test(k) && ["string", "number", "boolean"].includes(typeof v)) out.push([k, clean(String(v), 255)]);
  }
  return Object.fromEntries(out);
}

const Time = z.object({ site: Body.shape.site, kind: z.literal("time"), vid: z.uuid(), eid: z.uuid(), seconds: z.number().int().min(0).max(1800) });

/** How long a page view was on screen, as collect_time() takes it, or null when it isn't one of ours. */
export function readTime(body: unknown, origin: string | null): { key: string; host: string; time: { vid: string; eid: string; seconds: number } } | null {
  const parsed = Time.safeParse(body);
  const from = url(origin);
  if (!parsed.success || !from || !/^https?:$/.test(from.protocol)) return null;
  const { site, vid, eid, seconds } = parsed.data;
  return { key: site, host: bare(from.hostname), time: { vid, eid, seconds } };
}

export type Collected = { key: string; host: string; event: Record<string, unknown> };

/** One event as collect() takes it, or null when it isn't one of ours. `host` is the website it was sent from, `net`
 *  what the address said (src/lib/network.ts) and the browser's language. */
export function readEvent(body: unknown, origin: string | null, ua: string, net: { country?: string | null; hosting?: boolean; language?: string | null } = {}): Collected | null {
  const parsed = Body.safeParse(body);
  const from = url(origin);
  if (!parsed.success || !from || !/^https?:$/.test(from.protocol)) return null;
  const b = parsed.data;
  const page = url(b.url);
  if (!page || !/^https?:$/.test(page.protocol)) return null;
  const landing = url(b.landing);
  const email = b.email && EMAIL.test(b.email) ? b.email.toLowerCase() : b.user_id && EMAIL.test(b.user_id) ? b.user_id.toLowerCase() : null;
  if (b.kind === "identify" && !b.user_id) return null;
  if (b.kind === "goal" && !b.name) return null;
  const event: Record<string, unknown> = {
    kind: b.kind,
    vid: b.vid,
    sid: b.sid,
    eid: b.eid,
    path: cleanPath(page.pathname),
    touch: touchOf(landing && /^https?:$/.test(landing.protocol) ? landing : page, b.ref),
    props: cleanProps(b.props),
    ...deviceOf(ua),
  };
  if (net.country) event.country = net.country;
  if (net.language) event.language = net.language;
  if (net.hosting) event.hosting = true;
  if (b.kind === "goal") event.name = b.name;
  if (b.kind === "link") {
    const to = url(b.href);
    if (!to || !/^https?:$/.test(to.protocol)) return null;
    // Cleaned as our own pages are, and never what's after the ?.
    event.props = { to: (bare(to.hostname) + cleanPath(to.pathname)).replace(/\/$/, "").slice(0, 500) };
  }
  if (b.kind === "identify") {
    event.user_id = EMAIL.test(b.user_id!) ? b.user_id!.toLowerCase() : b.user_id;
    if (email) event.email = email;
    if (b.person) event.name = b.person;
  }
  return { key: b.site, host: bare(from.hostname), event };
}
