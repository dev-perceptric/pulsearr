// An AI app signs itself out (RFC 7009): its connection ends. The answer is the same for a token we don't know.
import { OPEN, oauthError, preflight } from "../../../../lib/mcp/http.ts";
import { hashOf } from "../../../../lib/mcp/oauth.ts";
import { retryResult } from "../../../../lib/retry.ts";
import { adminClient } from "../../../../lib/serverAuth.ts";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight("POST, OPTIONS");

export async function POST(request: Request) {
  const token = new URLSearchParams((await request.text().catch(() => "")).slice(0, 20_000)).get("token");
  if (!token) return oauthError("invalid_request");
  const { error } = await retryResult(() => adminClient().rpc("mcp_revoke", { p_token: hashOf(token) }));
  if (error) {
    console.error("mcp_revoke failed:", error.message);
    return oauthError("server_error", 503);
  }
  return new Response(null, { status: 200, headers: OPEN });
}
