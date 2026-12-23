import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Usage } from "./billing.ts";
import { TRIAL_DAYS, TRIAL_NAMED } from "./plans.ts";
import { retryResult } from "./retry.ts";
import { HttpError } from "./serverAuth.ts";

/** This workspace's plan and what it used this month (plan_usage). With `trial`, its free trial starts when it hasn't had one. */
export async function usageOf(db: Pick<SupabaseClient, "rpc">, ws: string, trial: boolean): Promise<Usage & Record<string, unknown>> {
  if (trial) {
    const { error } = await retryResult(() => db.rpc("start_trial", { p_ws: ws, p_days: TRIAL_DAYS, p_companies: TRIAL_NAMED }));
    if (error) throw new Error(`start_trial: ${error.message}`);
  }
  const { data, error } = await retryResult(() => db.rpc("plan_usage", { p_ws: ws }));
  if (error) throw new Error(`plan_usage: ${error.message}`);
  if (!data) throw new HttpError(404, "That workspace is gone.");
  return data;
}
