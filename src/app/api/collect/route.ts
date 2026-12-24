// One event from the script on a customer's website (public/js/pulse.js): a page view, a goal or an identify. Public,
// so it says nothing back beyond whether the event was taken, checks which website sent it (Origin against the site's
// domain, in collect()), and is limited per address and per site. The body comes as text, so browsers send it without
// asking first (no CORS preflight). The address is never kept: it gives the country and whether it's a rented server,
// and a salted hash of it counts for the limit. When the team names companies, it also goes to that lookup
// (src/lib/companies.ts), unless the browser asked not to be tracked. A page view is answered 202 when this server takes
// more (COLLECT_MORE), and only then does the script send time on page and clicks on links that lead off the site.
import { nameCompanyLater, saidNo } from "../../../lib/companies.ts";
import { collectMore } from "../../../lib/env.ts";
import { networkOf } from "../../../lib/network.ts";
import { clientIp, ipHash } from "../../../lib/rate.ts";
import { retryResult } from "../../../lib/retry.ts";
import { adminClient } from "../../../lib/serverAuth.ts";
import { isBot, languageOf, readEvent, readTime } from "../../../lib/visits.ts";

export const dynamic = "force-dynamic";

const HEADERS = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
const MAX_BODY = 16_000;
const done = (status: number) => new Response(null, { status, headers: HEADERS });

export function OPTIONS() {
  return new Response(null, { status: 204, headers: { ...HEADERS, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" } });
}

export async function POST(request: Request) {
  const ua = request.headers.get("user-agent") ?? "";
  if (isBot(ua)) return done(204);
  const raw = await request.text().catch(() => "");
  if (raw.length > MAX_BODY) return done(413);
  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {}
  const ip = clientIp(request.headers);
  if ((body as { kind?: unknown } | null)?.kind === "time") return time(body, request.headers.get("origin"), ip);
  const more = collectMore();
  const e = readEvent(body, request.headers.get("origin"), ua, { ...(await networkOf(ip)), language: more ? languageOf(request.headers.get("accept-language")) : null });
  if (!e) return done(400);
  if (e.event.kind === "link" && !more) return done(204);
  try {
    // Safe to try again: an event is stored once by its id.
    const { data, error } = await retryResult(() => adminClient().rpc("collect", { p_key: e.key, p_host: e.host, p_ip_hash: ipHash(ip), p_event: e.event }), { tries: 3, baseMs: 100 });
    if (error) throw new Error(error.message);
    if (data === "look" && !saidNo(request.headers)) nameCompanyLater(e.key, String(e.event.vid), ip);
    return done(data === "unknown" ? 404 : data === "busy" ? 429 : e.event.kind === "pageview" && more ? 202 : 204);
  } catch (err) {
    console.error("collect failed:", err instanceof Error ? err.message : err);
    return done(503); // the script sends it again
  }
}

async function time(body: unknown, origin: string | null, ip: string) {
  // Switched off since this page was opened: dropped, and nothing to try again.
  if (!collectMore()) return done(204);
  const t = readTime(body, origin);
  if (!t) return done(400);
  try {
    // Safe to try again: the longest time wins.
    const { data, error } = await retryResult(() => adminClient().rpc("collect_time", { p_key: t.key, p_host: t.host, p_ip_hash: ipHash(ip), p_time: t.time }), { tries: 3, baseMs: 100 });
    if (error) throw new Error(error.message);
    return done(data === "unknown" ? 404 : data === "busy" ? 429 : 204);
  } catch (err) {
    console.error("collect time failed:", err instanceof Error ? err.message : err);
    return done(503);
  }
}
