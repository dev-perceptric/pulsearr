// The person pressed Allow on /connect: checks the app's request again, then makes the connection and the address to go back to.
import { appUrl } from "../../../../lib/env.ts";
import { backTo, hashOf, isId, newSecret, readAsk, type App } from "../../../../lib/mcp/oauth.ts";
import { limit } from "../../../../lib/rate.ts";
import { retryResult } from "../../../../lib/retry.ts";
import { adminClient, errorResponse, HttpError, requireMember } from "../../../../lib/serverAuth.ts";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { workspace_id?: unknown; ask?: Record<string, unknown> } | null;
    const { userId } = await requireMember(request, body?.workspace_id);
    const db = adminClient();
    if (!(await limit(`mcp-allow:${userId}`, 30, 3600, db))) throw new HttpError(429, "That's a lot of connections. Try again in an hour.");
    const q = body?.ask ?? {};
    const client = isId(q.client_id) ? await retryResult(() => db.rpc("mcp_client", { p_client: q.client_id })) : null;
    if (client?.error) throw client.error;
    const app = appUrl();
    const r = readAsk(q, (client?.data ?? null) as App | null, app);
    if (!("ask" in r)) throw new HttpError(400, "This request isn't right. Start again from the AI app.");
    const code = newSecret();
    const { error } = await db.rpc("mcp_allow", { p_client: r.ask.client, p_user: userId, p_ws: body!.workspace_id, p_code: hashOf(code), p_challenge: r.ask.challenge, p_uri: r.ask.uri });
    if (error) throw error;
    return Response.json({ to: backTo(r.ask.uri, app, r.ask.state, { code }) }, { headers: NO_STORE });
  } catch (e) {
    return errorResponse(e, NO_STORE);
  }
}
