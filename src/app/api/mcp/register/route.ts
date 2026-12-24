// An AI app registers itself before it asks anyone to connect (RFC 7591). It gets an id and no secret.
import { clientIp, ipHash, limit } from "../../../../lib/rate.ts";
import { OPEN, oauthError, preflight } from "../../../../lib/mcp/http.ts";
import { readRegistration, SCOPE } from "../../../../lib/mcp/oauth.ts";
import { adminClient } from "../../../../lib/serverAuth.ts";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight("POST, OPTIONS");

export async function POST(request: Request) {
  const db = adminClient();
  // Claude and ChatGPT register everyone's connections from a few addresses, so this leaves them plenty of room.
  if (!(await limit(`mcp-register:${ipHash(clientIp(request.headers))}`, 300, 3600, db))) return oauthError("temporarily_unavailable", 429);
  const text = await request.text().catch(() => "");
  let body: unknown = null;
  try {
    if (text.length <= 20_000) body = JSON.parse(text);
  } catch {}
  const app = readRegistration(body);
  if (!app) return oauthError("invalid_redirect_uri");
  const { data, error } = await db.rpc("mcp_register", { p_name: app.name, p_uris: app.uris });
  if (error || !data) {
    console.error("mcp_register failed:", error?.message);
    return oauthError("server_error", 500);
  }
  return Response.json(
    { client_id: data, client_id_issued_at: Math.floor(Date.now() / 1000), client_name: app.name, redirect_uris: app.uris, grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none", scope: SCOPE },
    { status: 201, headers: OPEN },
  );
}
