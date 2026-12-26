// What the workspace is on and what it used this month: POST { workspace_id, fresh? } from any member. The free plan starts
// the first time this is asked with billing on. `fresh` (the Plan page) asks Stripe first, so coming back from paying
// shows the new plan even when the webhook is late.
import { billingStripe, syncCustomer } from "../../../../lib/billing.ts";
import { billingOn, companiesReady } from "../../../../lib/env.ts";
import { usageOf } from "../../../../lib/planServer.ts";
import { planStatus } from "../../../../lib/planStatus.ts";
import { limit } from "../../../../lib/rate.ts";
import { adminClient, errorResponse, requireMember } from "../../../../lib/serverAuth.ts";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { workspace_id?: unknown; fresh?: unknown } | null;
    await requireMember(request, body?.workspace_id);
    const ws = body!.workspace_id as string;
    const db = adminClient();
    const billing = billingOn();
    let use = await usageOf(db, ws, billing);
    if (billing && body!.fresh === true && use.customer_id && (await limit(`plan-fresh:${ws}`, 20, 60, db))) {
      try {
        await syncCustomer(billingStripe(), db, use.customer_id);
        use = await usageOf(db, ws, false);
      } catch (e) {
        // What we knew is still right to show; the webhook brings the rest.
        console.error("Plan refresh failed:", e instanceof Error ? e.message : e);
      }
    }
    return Response.json(planStatus(use, { billing, companies: companiesReady() }), { headers: NO_STORE });
  } catch (e) {
    return errorResponse(e, NO_STORE);
  }
}
