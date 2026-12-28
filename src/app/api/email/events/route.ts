// Claritia calls this when an email bounced, was marked as spam or couldn't be sent. The address stays in Claritia's
// Logs; only the email's id goes in ours. Claritia signs like Stripe does, so the same check reads it.
import { claritiaWebhookSecret } from "../../../../lib/env.ts";
import { verifySignature } from "../../../../lib/stripe/index.ts";

export const dynamic = "force-dynamic";

const reply = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const body = await request.text();
  try {
    verifySignature(body, request.headers.get("claritia-signature"), claritiaWebhookSecret());
  } catch {
    return reply({ error: "Bad signature" }, 401);
  }
  try {
    const e = JSON.parse(body) as { type?: string; data?: { id?: string; email?: string } };
    if (/^email\.(bounced|complained|suppressed|failed)$/.test(e.type ?? "")) console.error(`An email didn't arrive: ${e.type}, ${e.data?.email ?? "unknown"}, Claritia id ${e.data?.id ?? "unknown"}`);
  } catch {
    return reply({ error: "Bad event" }, 400);
  }
  return reply({ received: true });
}
