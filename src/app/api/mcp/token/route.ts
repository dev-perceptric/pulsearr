// Trades a sign-in code, or a refresh token, for new tokens (OAuth 2.1). Only their hashes are kept.
import { appUrl } from "../../../../lib/env.ts";
import { OPEN, oauthError, preflight } from "../../../../lib/mcp/http.ts";
import { challengeOf, hashOf, newSecret, readTokenAsk, SCOPE } from "../../../../lib/mcp/oauth.ts";
import { clientIp, ipHash, limit } from "../../../../lib/rate.ts";
import { adminClient } from "../../../../lib/serverAuth.ts";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight("POST, OPTIONS");

export async function POST(request: Request) {
  const db = adminClient();
  if (!(await limit(`mcp-token:${ipHash(clientIp(request.headers))}`, 1200, 600, db))) return oauthError("temporarily_unavailable", 429);
  const ask = readTokenAsk(new URLSearchParams((await request.text().catch(() => "")).slice(0, 20_000)), appUrl());
  if ("error" in ask) return oauthError(ask.error, ask.error === "invalid_client" ? 401 : 400);
  const access = newSecret();
  const refresh = newSecret();
  // Not tried again here: a code works once, and the app itself asks again with its refresh token.
  const { data, error } =
    "refresh" in ask
      ? await db.rpc("mcp_refresh", { p_client: ask.client, p_refresh: hashOf(ask.refresh), p_access: hashOf(access), p_next: hashOf(refresh) })
      : await db.rpc("mcp_exchange", { p_client: ask.client, p_code: hashOf(ask.code), p_challenge: challengeOf(ask.verifier), p_uri: ask.uri, p_access: hashOf(access), p_refresh: hashOf(refresh) });
  if (error) {
    console.error("MCP token failed:", error.message);
    return oauthError("server_error", 500);
  }
  if (data !== true) return oauthError("invalid_grant");
  return Response.json({ access_token: access, token_type: "Bearer", expires_in: 3600, refresh_token: refresh, scope: SCOPE }, { headers: OPEN });
}
