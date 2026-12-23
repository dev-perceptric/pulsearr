// The webhook of our own Stripe account: checkout.session.completed and customer.subscription.created, updated and
// deleted. Checks the signature, then asks Stripe what the customer has now (syncCustomer), so the event's own copy is
// never trusted and one that comes twice or late changes nothing. A customer we don't have is ignored with 200; when
// Stripe or the database doesn't answer it's 500, and Stripe sends it again.
import { billingStripe, syncCustomer } from "../../../../lib/billing.ts";
import { billingOn, billingWebhookSecret } from "../../../../lib/env.ts";
import { retryResult } from "../../../../lib/retry.ts";
import { adminClient } from "../../../../lib/serverAuth.ts";
import { parseEvent, SignatureError, verifySignature } from "../../../../lib/stripe/index.ts";

export const dynamic = "force-dynamic";

const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const TYPES = /^(checkout\.session\.completed|customer\.subscription\.\w+)$/;

export async function POST(request: Request) {
  if (!billingOn()) return reply({ error: "Not set up" }, 503);
  const body = await request.text();
  if (body.length > 1_000_000) return reply({ error: "Too large" }, 413);
  let event: ReturnType<typeof parseEvent>;
  try {
    verifySignature(body, request.headers.get("stripe-signature"), billingWebhookSecret());
    event = parseEvent(JSON.parse(body));
  } catch (e) {
    return reply({ error: e instanceof SignatureError ? "Bad signature" : "Bad event" }, 400);
  }
  if (!event) return reply({ error: "Bad event" }, 400);
  const customer = event.customer_id;
  if (event.account || !TYPES.test(event.type) || !customer) return reply({ received: true, ignored: "not about a plan" });
  try {
    const db = adminClient();
    const { data, error } = await retryResult(() => db.from("workspace_plans").select("workspace_id").eq("customer_id", customer).maybeSingle());
    if (error) throw new Error(error.message);
    if (!data) return reply({ received: true, ignored: "unknown customer" });
    await syncCustomer(billingStripe(), db, customer);
    return reply({ received: true });
  } catch (e) {
    console.error(`Billing webhook ${event.id} not kept:`, e instanceof Error ? e.message : e);
    return reply({ error: "Not kept" }, 500);
  }
}
