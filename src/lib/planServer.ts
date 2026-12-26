import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Usage } from "./billing.ts";
import { FREE_EVENTS, TRIAL_DAYS, TRIAL_NAMED } from "./plans.ts";
import { retryResult } from "./retry.ts";
import { HttpError } from "./serverAuth.ts";

/** This workspace's plan and what it used this month (plan_usage). With `start`, its free plan starts when it has no plan yet. */
export async function usageOf(db: Pick<SupabaseClient, "rpc">, ws: string, start: boolean): Promise<Usage & Record<string, unknown>> {
  if (start) {
    const { error } = await retryResult(() => db.rpc("start_plan", { p_ws: ws, p_free: FREE_EVENTS, p_days: TRIAL_DAYS, p_companies: TRIAL_NAMED }));
    if (error) throw new Error(`start_plan: ${error.message}`);
  }
  const { data, error } = await retryResult(() => db.rpc("plan_usage", { p_ws: ws }));
  if (error) throw new Error(`plan_usage: ${error.message}`);
  if (!data) throw new HttpError(404, "That workspace is gone.");
  return data;
}
