// Someone picked a plan: POST { workspace_id, plan, events, every } from an owner or admin → { url }, the Stripe page
// where they pay or confirm the change (src/lib/billing.ts).
import { billingStripe, choosePlan } from "../../../../lib/billing.ts";
import { billingOn, companiesReady } from "../../../../lib/env.ts";
import { usageOf } from "../../../../lib/planServer.ts";
import { readPick } from "../../../../lib/plans.ts";
import { limit } from "../../../../lib/rate.ts";
import { retryResult } from "../../../../lib/retry.ts";
import { adminClient, errorResponse, HttpError, requireMember } from "../../../../lib/serverAuth.ts";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const caller = await requireMember(request, body?.workspace_id, { admin: true });
    const ws = body!.workspace_id as string;
    if (!billingOn()) throw new HttpError(503, "Plans aren't for sale yet.");
    const pick = readPick(body);
    if (!pick) throw new HttpError(400, "Pick one of the plans.");
    if (pick.plan === "companies" && !companiesReady()) throw new HttpError(409, "Companies isn't for sale yet.");
    const db = adminClient();
    if (!(await limit(`choose:${ws}`, 20, 60, db))) throw new HttpError(429, "That's a lot of tries. Wait a minute and try again.");
    const { data, error } = await retryResult(() => db.from("workspaces").select("id, name").eq("id", ws).maybeSingle<{ id: string; name: string }>());
    if (error) throw new Error(error.message);
    if (!data) throw new HttpError(404, "That workspace is gone.");
    const url = await choosePlan(billingStripe(), db, { workspace: data, user: { id: caller.userId, email: caller.user.email ?? null } }, await usageOf(db, ws, true), pick);
    return Response.json({ url }, { headers: NO_STORE });
  } catch (e) {
    return errorResponse(e, NO_STORE);
  }
}
