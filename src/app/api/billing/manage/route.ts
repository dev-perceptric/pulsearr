// "Manage billing": POST { workspace_id } from an owner or admin → { url }, Stripe's page with the card, the invoices and
// the button to cancel.
import { billingStripe, manageUrl } from "../../../../lib/billing.ts";
import { billingOn } from "../../../../lib/env.ts";
import { usageOf } from "../../../../lib/planServer.ts";
import { adminClient, errorResponse, HttpError, requireMember } from "../../../../lib/serverAuth.ts";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { workspace_id?: unknown } | null;
    await requireMember(request, body?.workspace_id, { admin: true });
    const use = billingOn() ? await usageOf(adminClient(), body!.workspace_id as string, false) : null;
    if (!use?.customer_id) throw new HttpError(409, "There's nothing to manage yet. Pick a plan first.");
    return Response.json({ url: await manageUrl(billingStripe(), use.customer_id) }, { headers: NO_STORE });
  } catch (e) {
    return errorResponse(e, NO_STORE);
  }
}
