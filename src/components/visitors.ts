"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useEffect } from "react";
import type { Interval } from "@/lib/ranges";
import { retryResult } from "@/lib/retry";
import { parseBreakdown, type Dim, type Filters } from "./breakdownState";
import { parseBuyers, parseExplore, parseViews, withTotal, type Buyers } from "./exploreState";
import { parseMoment, parseOverview } from "./overviewState";
import { parseHours, parseLinks, parseOnNow, parsePage, parsePages } from "./pagesState";
import { useLoad } from "./ui";
import { parseChannels, parseJourney, parseProfile, parseQuality, parseSites, parseVisitors, SITE_COLUMNS, type By, type Show, type Step, type VisitorRow } from "./visitorState";

// What the Overview, Visitors, Channels and Website screens read (011_visitors.sql to 013_breakdowns.sql, 020_explore.sql,
// 023_pages.sql and 026_links.sql), with hiccups tried again.

type Sb = Pick<SupabaseClient, "rpc" | "from">;

async function rpc(sb: Sb, fn: string, args: Record<string, unknown>): Promise<unknown> {
  const r = await retryResult(() => sb.rpc(fn, args));
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

const WAITING_MS = 5_000;

/** The workspace's websites. While none has had a visit, or the one named by `watch` hasn't, they're read again every 5
 *  seconds with the tab showing, so a first visit opens the screen by itself. */
export function useSites(sb: Sb, ws: string, watch: string | null = null) {
  const load = useLoad(
    async () => {
      const r = await retryResult(() => sb.from("sites").select(SITE_COLUMNS).eq("workspace_id", ws).order("created_at", { ascending: true }));
      if (r.error) throw new Error(r.error.message);
      return parseSites(r.data);
    },
    ws,
    `sites:${ws}`,
  );
  const waiting = watch ? load.data?.some((s) => s.id === watch && !s.last_event_at) : load.data?.length && !load.data.some((s) => s.last_event_at);
  const { reload } = load;
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => !document.hidden && reload(), WAITING_MS);
    return () => clearInterval(t);
  }, [waiting, reload]);
  return load;
}

export const VISITORS_PAGE = 50;
export const loadVisitors = async (sb: Sb, ws: string, show: Show, search: string, after?: VisitorRow, pick: { source?: string | null; site?: string | null } = {}) =>
  parseVisitors(await rpc(sb, "visitor_list", { p_ws: ws, p_show: show, p_search: search || null, p_before: after?.last_seen ?? null, p_before_id: after?.id ?? null, p_limit: VISITORS_PAGE, p_source: pick.source ?? null, p_site: pick.site ?? null }));

export const loadProfile = async (sb: Sb, ws: string, id: string) => parseProfile(await rpc(sb, "visitor_profile", { p_ws: ws, p_id: id }));

export const JOURNEY_PAGE = 100;
export const loadJourney = async (sb: Sb, ws: string, id: string, before?: Step) => parseJourney(await rpc(sb, "visitor_journey", { p_ws: ws, p_id: id, p_before: before?.at ?? null, p_limit: JOURNEY_PAGE }));

export const loadChannels = async (sb: Sb, ws: string, by: By, r: { from: string; to: string }, site: string | null = null) => parseChannels(await rpc(sb, "channel_report", { p_ws: ws, p_by: by, p_from: r.from, p_to: r.to, p_site: site }));

export const loadQuality = async (sb: Sb, ws: string, by: By, site: string | null = null) => parseQuality(await rpc(sb, "channel_quality", { p_ws: ws, p_by: by, p_site: site }));

export const loadOverview = async (sb: Sb, ws: string, r: { from: string; to: string }, every: Interval, site: string | null = null, filters: Filters = {}) =>
  parseOverview(await rpc(sb, "overview", { p_ws: ws, p_from: r.from, p_to: r.to, p_interval: every, p_site: site, p_filters: filters }));

export const loadBreakdown = async (sb: Sb, ws: string, by: Dim, r: { from: string; to: string }, site: string | null = null, filters: Filters = {}) =>
  parseBreakdown(by, await rpc(sb, "breakdown", { p_ws: ws, p_by: by, p_from: r.from, p_to: r.to, p_site: site, p_filters: filters }));

export const loadExplore = (sb: Sb, ws: string, by: Dim, r: { from: string; to: string }, site: string | null, filters: Filters) =>
  withTotal(by, async (d) => parseExplore(d, await rpc(sb, "explore", { p_ws: ws, p_by: d, p_from: r.from, p_to: r.to, p_site: site, p_filters: filters })));

export async function loadBuyers(sb: Sb, ws: string, r: { from: string; to: string }, site: string | null, filters: Filters): Promise<Buyers> {
  const v = parseBuyers(await rpc(sb, "explore_customers", { p_ws: ws, p_from: r.from, p_to: r.to, p_site: site, p_filters: filters }));
  if (!v) throw new Error("Couldn't load these customers. Try again.");
  return v;
}

type Days = { from: string; to: string };
const orThrow = <T>(v: T | null, what: string): T => {
  if (!v) throw new Error(`Couldn't load ${what}. Try again.`);
  return v;
};
export const loadPages = async (sb: Sb, ws: string, r: Days, site: string | null, filters: Filters) =>
  orThrow(parsePages(await rpc(sb, "pages", { p_ws: ws, p_from: r.from, p_to: r.to, p_site: site, p_filters: filters })), "your pages");
export const loadPage = async (sb: Sb, ws: string, path: string, r: Days, site: string | null, filters: Filters) =>
  orThrow(parsePage(await rpc(sb, "page", { p_ws: ws, p_path: path, p_from: r.from, p_to: r.to, p_site: site, p_filters: filters })), "this page");
export const loadHours = async (sb: Sb, ws: string, r: Days, tz: string, site: string | null, filters: Filters) =>
  parseHours(await rpc(sb, "busy_hours", { p_ws: ws, p_from: r.from, p_to: r.to, p_tz: tz, p_site: site, p_filters: filters }));
export const loadLinks = async (sb: Sb, ws: string, r: Days, site: string | null, filters: Filters) =>
  orThrow(parseLinks(await rpc(sb, "links", { p_ws: ws, p_from: r.from, p_to: r.to, p_site: site, p_filters: filters })), "your links");
export const loadOnNow = async (sb: Sb, ws: string, site: string | null) => orThrow(parseOnNow(await rpc(sb, "on_now", { p_ws: ws, p_site: site })), "who's here now");

export async function loadViews(sb: Sb, ws: string) {
  const r = await retryResult(() => sb.from("saved_views").select("id, name, query, created_by").eq("workspace_id", ws).order("created_at", { ascending: true }));
  if (r.error) throw new Error(r.error.message);
  return parseViews(r.data);
}

export const loadMoment = async (sb: Sb, ws: string, id: string) => parseMoment(await rpc(sb, "moment", { p_ws: ws, p_id: id }));
