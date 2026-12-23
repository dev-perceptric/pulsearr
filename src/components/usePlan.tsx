"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { withRetry } from "@/lib/retry";
import type { PlanStatus } from "@/lib/planStatus";
import { postJson, useLoad } from "./ui";

// The workspace's plan for every screen (docs/plans.md), asked once by the shell. Null until it's known, and in the public
// demo: nothing is ever locked because this didn't answer. The last answer is kept on this browser, so the sidebar draws
// whole on a reload.

export type Plan = { status: PlanStatus | null; error: string; reload: () => void };
export const PlanCtx = createContext<Plan>({ status: null, error: "", reload: () => {} });
export const usePlan = () => useContext(PlanCtx);

const KEY = "pulsearr:plan";
const read = (ws: string): PlanStatus | null => {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as { ws?: string; status?: PlanStatus } | null;
    return v?.ws === ws && v.status ? v.status : null;
  } catch {
    return null;
  }
};
export const forgetPlan = () => {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
};

export const askPlan = (ws: string, fresh = false) => withRetry(() => postJson<PlanStatus>("/api/billing/plan", { workspace_id: ws, fresh }), { tries: 3 });

export function PlanProvider({ workspace, children }: { workspace: string | null; children: (plan: PlanStatus | null) => React.ReactNode }) {
  const load = useLoad(async () => (workspace ? { ws: workspace, status: await askPlan(workspace) } : null), workspace ?? "", workspace ? `plan:${workspace}` : undefined);
  const fresh = load.data && load.data.ws === workspace ? load.data.status : null;
  const last = useMemo(() => (workspace ? read(workspace) : null), [workspace]);
  useEffect(() => {
    if (!fresh || !workspace) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ ws: workspace, status: fresh }));
    } catch {}
  }, [fresh, workspace]);
  const { error, reload } = load;
  const status = fresh ?? last;
  const plan = useMemo<Plan>(() => ({ status, error, reload }), [status, error, reload]);
  return <PlanCtx.Provider value={plan}>{children(status)}</PlanCtx.Provider>;
}
