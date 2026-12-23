import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { companiesReady } from "./env.ts";
import { companyOn, MoltsetsBusy, MoltsetsError, type MoltsetsDeps } from "./moltsets.ts";
import { ipHash } from "./rate.ts";
import { retryResult, sleep } from "./retry.ts";
import { adminClient } from "./serverAuth.ts";

// Names the company behind one visitor (docs/plans.md, Companies), after collect() answered 'look'. The address is held
// in memory for as long as this takes: it goes to MoltSets when nobody has asked about its network in 30 days, and only
// a salted hash is stored. When anything fails the visitor stays as they were, and their next page view tries again.

/** Lookups going at once; more than this wait for the visitor's next page. */
const AT_ONCE = 20;
let going = 0;
/** MoltSets asked us to wait, or refused the key: nobody is asked until then. */
let pausedUntil = 0;

/** What counts as one network: an IPv4 address, or the /64 an IPv6 address is in. Null for one nobody outside can have. */
export function networkKey(raw: string): { ip: string; key: string } | null {
  const ip = raw.trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, "");
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (v4) {
    const [a, b, c, d] = v4.slice(1).map(Number) as [number, number, number, number];
    const inside = a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168);
    return Math.max(a, b, c, d) > 255 || inside ? null : { ip, key: ip };
  }
  if (!/^[0-9a-f:]+$/.test(ip) || (ip.match(/::/g) ?? []).length > 1 || !ip.includes(":")) return null;
  const [head = "", tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const gap = 8 - left.length - right.length;
  if (tail === undefined ? gap !== 0 : gap < 1) return null;
  const all = [...left, ...Array<string>(tail === undefined ? 0 : gap).fill("0"), ...right];
  if (all.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  // Addresses given out on the internet start with 2 or 3.
  const first = parseInt(all[0]!, 16);
  if (first < 0x2000 || first > 0x3fff) return null;
  return { ip, key: `${all.slice(0, 4).map((g) => parseInt(g, 16).toString(16)).join(":")}::/64` };
}

/** The browser asked not to be tracked, so its company is left alone. */
export const saidNo = (h: Headers) => h.get("sec-gpc") === "1" || h.get("dnt") === "1";

type Deps = MoltsetsDeps & { db?: Pick<SupabaseClient, "rpc">; now?: () => number; waitMs?: number };
export type Named = "known" | "full" | "off" | "wait" | "later";

export async function nameCompany(siteKey: string, vid: string, address: string, d: Deps = {}): Promise<Named> {
  const now = d.now ?? Date.now;
  const net = networkKey(address);
  if (!companiesReady() || !net) return "off";
  if (going >= AT_ONCE) return "later";
  going++;
  try {
    const db = d.db ?? adminClient();
    const hash = ipHash(`net:${net.key}`);
    const rpc = async (fn: string, args: Record<string, unknown>) => {
      const { data, error } = await retryResult(() => db.rpc(fn, args), { tries: 3, baseMs: 200 });
      if (error) throw new Error(`${fn}: ${error.message}`);
      return data as string;
    };
    const take = () => rpc("take_company", { p_key: siteKey, p_vid: vid, p_net: hash }) as Promise<Named | "ask">;
    if (now() < pausedUntil) return "later";
    let got = await take();
    if (got === "wait") {
      // Someone else on this network is being looked up right now.
      await sleep(d.waitMs ?? 2500);
      got = await take();
    }
    if (got !== "ask") return got;
    let domain: string | null = null;
    try {
      domain = await companyOn(net.ip, d);
    } catch (e) {
      if (e instanceof MoltsetsBusy) pausedUntil = now() + e.waitS * 1000;
      else if (e instanceof MoltsetsError && [401, 402, 403].includes(e.status)) pausedUntil = now() + 300_000;
      // An address they can't read has no company, and won't have one next time.
      else if (!(e instanceof MoltsetsError && (e.status === 400 || e.status === 422))) throw e;
      if (now() < pausedUntil) {
        console.error(`Company lookups wait until ${new Date(pausedUntil).toISOString()}: ${(e as Error).message}`);
        return "later";
      }
    }
    await rpc("answer_company", { p_net: hash, p_domain: domain });
    const last = await take();
    return last === "ask" ? "later" : last;
  } finally {
    going--;
  }
}

/** The same, started and left to finish on its own: the website never waits for it. */
export function nameCompanyLater(siteKey: string, vid: string, address: string) {
  nameCompany(siteKey, vid, address).catch((e: unknown) => console.error("Company lookup failed:", e instanceof Error ? e.message : e));
}

/** Start asking again (tests). */
export const forgetPause = () => void (pausedUntil = 0);
