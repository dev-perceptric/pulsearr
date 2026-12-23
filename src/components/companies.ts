"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { retryResult } from "@/lib/retry";
import { askConfirm } from "./Dialogs";
import { parseCompanies, parseCompany, type CompanyShow } from "./companyState";
import { rpcWrite } from "./rpcWrite";
import { notify } from "./Undo";
import { announceChange } from "./ui";

// What the Companies screens read and change (016_plans.sql), with hiccups tried again.

type Sb = Pick<SupabaseClient, "rpc">;
async function rpc(sb: Sb, fn: string, args: Record<string, unknown>): Promise<unknown> {
  const r = await retryResult(() => sb.rpc(fn, args));
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

export const COMPANIES_PAGE = 50;
/** As far as company_list goes: a list to work from, and not an export. */
export const COMPANIES_MOST = 1000;
export const loadCompanies = async (sb: Sb, ws: string, show: CompanyShow, search: string, offset = 0) =>
  parseCompanies(await rpc(sb, "company_list", { p_ws: ws, p_show: show, p_search: search || null, p_offset: offset, p_limit: COMPANIES_PAGE }));
export const loadCompany = async (sb: Sb, ws: string, id: string) => parseCompany(await rpc(sb, "company_profile", { p_ws: ws, p_id: id }));
/** The company behind each visitor of a page of the visitors list, by the row's id. */
export async function loadVisitorCompanies(sb: Sb, ws: string, ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const rows = await rpc(sb, "visitor_companies", { p_ws: ws, p_ids: ids });
  return new Map((Array.isArray(rows) ? rows : []).map((r: { id: string; company: string }) => [r.id, r.company]));
}

/** Turn Companies on or off, or Europe with it. Asks first where it changes what happens to visitors' data. */
export async function setCompanies(sb: Sb, ws: string, to: { on: boolean; europe: boolean }, was: { on: boolean; europe: boolean }): Promise<boolean> {
  if (to.on && !was.on) {
    const ok = await askConfirm("Turn on Companies?", {
      body: "We look up the network each visitor comes from with MoltSets, a company data provider, and show you the company when there is one. Your privacy policy should say so. Visitors in the EU, the UK and Switzerland stay off.",
      ok: "Turn on",
    });
    if (!ok) return false;
  } else if (to.europe && !was.europe) {
    const ok = await askConfirm("Include Europe too?", {
      body: "In the EU, the UK and Switzerland, visitors usually have to agree to this before it happens. Turn it on only if your website asks them first.",
      ok: "Include Europe",
    });
    if (!ok) return false;
  }
  const r = await rpcWrite(sb, "set_companies", { p_ws: ws, p_on: to.on, p_europe: to.europe });
  if (!r.ok) {
    notify(r.hiccup ? "Couldn't save that." : r.message, r.hiccup ? { label: "Retry", run: () => void setCompanies(sb, ws, to, to) } : undefined);
    return false;
  }
  announceChange();
  return true;
}
