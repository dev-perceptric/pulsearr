// MoltSets, which says whose network an address belongs to, and what a company does. Used only while Companies is on
// (companiesReady in env.ts). Addresses are sent one at a time and never kept, here or in a log.
//
//   companyOn(ip)          the domain of the company on this network, or null: none, several, or one that isn't a visitor
//                          (a cloud, a host, an internet provider)
//   profilesOf(domains)    name, industry, size and place, for up to 25 domains
//
// A timeout, a network drop and a 5xx are tried again (src/lib/retry.ts). A 429 is thrown at once as MoltsetsBusy, with
// how long to wait: their limits run over 5 hours, so waiting inside a request can't help.

import { moltsetsKey } from "./env.ts";
import { fetchWithRetry, HttpStatusError, type RetryOptions } from "./retry.ts";

const API = "https://api.moltsets.com/api/v1/tools";
/** A network shared by several companies names one only when it holds at least half. */
export const MIN_SHARE = 0.5;
export const PROFILES_AT_ONCE = 25;

export class MoltsetsError extends Error {
  status: number;
  constructor(status: number, code: string) {
    super(`MoltSets answered ${status}: ${code}`);
    this.name = "MoltsetsError";
    this.status = status;
  }
}
/** Over MoltSets' limit for now. */
export class MoltsetsBusy extends MoltsetsError {
  waitS: number;
  constructor(waitS: number) {
    super(429, "too many requests");
    this.name = "MoltsetsBusy";
    this.waitS = waitS;
  }
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Obj) : {});
const text = (v: unknown, max = 200): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const domainOf = (v: unknown): string | null => {
  const d = (text(v, 300) ?? "").toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/^www\./, "").replace(/[/?#:].*$/, "");
  return d.length <= 253 && /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(d) ? d : null;
};

// Clouds, hosts and home or mobile internet: "comcast.net" and "bt.co.uk" match, "northwind.io" doesn't.
const NOT_COMPANIES =
  /(^|\.)(amazonaws|googleusercontent|azure|cloudflare|akamai|fastly|digitalocean|linode|ovh|ovhcloud|hetzner|vultr|comcast|xfinity|verizon|att|spectrum|charter|cox|centurylink|lumen|tmobile|t-mobile|vodafone|orange|bt|virginmedia|sky|telefonica|movistar|deutsche-telekom|telekom|rogers|bell|shaw|telus|telstra|optus|airtel|jio|starlink|frontier|windstream|mediacom|altice|optimum|free|sfr|bouygues|bouyguestelecom|kpn|ziggo|swisscom|proximus|telenor|telia|singtel|viettel|vnpt|fpt)\.(com|net|org|[a-z]{2}|(co|com|net)\.[a-z]{2})$/;
export const isCompany = (domain: string) => !NOT_COMPANIES.test(domain);

/** What a share says: MoltSets writes it as "1.0" for all of the network. */
const share = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? (n > 1 ? n / 100 : n) : 0;
};

/** The company in an ip_to_company answer, or null. */
export function readCompany(body: unknown): string | null {
  const b = obj(body);
  const list = b.status === "ok" ? obj(b.results).companies : null;
  if (!Array.isArray(list)) return null;
  const top = list.map((c) => ({ domain: domainOf(obj(c).domain), share: share(obj(c).percentage) })).sort((a, z) => z.share - a.share)[0];
  return top?.domain && top.share >= MIN_SHARE && isCompany(top.domain) ? top.domain : null;
}

export type CompanyProfile = { domain: string; name: string | null; industry: string | null; size: string | null; city: string | null; country: string | null };

/** The companies in a search_companies answer. */
export function readProfiles(body: unknown): CompanyProfile[] {
  const list = obj(obj(body).results).results;
  return (Array.isArray(list) ? list : []).map(obj).flatMap((r) => {
    const domain = domainOf(r.domain);
    return domain ? [{ domain, name: text(r.name), industry: text(r.industry), size: text(r.employee_range, 40), city: text(r.city), country: text(r.country) }] : [];
  });
}

export type MoltsetsDeps = { fetch?: typeof fetch; key?: string; signal?: AbortSignal; retry?: RetryOptions };

async function ask(tool: string, body: object, d: MoltsetsDeps): Promise<unknown> {
  let res: Response;
  try {
    res = await fetchWithRetry(
      `${API}/${tool}`,
      { method: "POST", headers: { Authorization: `Bearer ${d.key ?? moltsetsKey()}`, "Content-Type": "application/json", "User-Agent": "PulseARR/1.0" }, body: JSON.stringify(body) },
      { tries: 3, baseMs: 400, maxRetryAfterMs: 0, timeoutMs: 8_000, fetch: d.fetch, signal: d.signal, ...d.retry },
    );
  } catch (e) {
    if (e instanceof HttpStatusError) throw e.status === 429 ? busy(e.headers) : new MoltsetsError(e.status, "no answer");
    throw e;
  }
  if (res.status === 429) throw busy(res.headers);
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new MoltsetsError(res.status, text(obj(obj(data).error).code, 60) ?? "error");
  return data;
}

const busy = (h: Headers) => {
  const s = Number(h.get("retry-after"));
  return new MoltsetsBusy(Number.isFinite(s) && s > 0 ? Math.min(Math.ceil(s), 6 * 3600) : 300);
};

export const companyOn = async (ip: string, d: MoltsetsDeps = {}) => readCompany(await ask("ip_to_company", { ip_address: ip }, d));

export async function profilesOf(domains: string[], d: MoltsetsDeps = {}): Promise<CompanyProfile[]> {
  if (!domains.length) return [];
  const asked = new Set(domains.slice(0, PROFILES_AT_ONCE));
  return readProfiles(await ask("search_companies", { domain: [...asked], limit: PROFILES_AT_ONCE }, d)).filter((p) => asked.has(p.domain));
}
