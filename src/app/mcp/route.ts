// The MCP server (docs/mcp.md): AI apps such as Claude and ChatGPT ask about one workspace here, read-only. The official
// package speaks both the 2026 protocol and the ones before it. Nothing is kept between requests.
import { bearerAuthChallengeResponse, createMcpHandler, OAuthError, OAuthErrorCode } from "@modelcontextprotocol/server";
import { appUrl } from "../../lib/env.ts";
import { OPEN, preflight } from "../../lib/mcp/http.ts";
import { hashOf, SCOPE } from "../../lib/mcp/oauth.ts";
import { pulseServer, ToolError, type Read } from "../../lib/mcp/tools.ts";
import { limit } from "../../lib/rate.ts";
import { retryResult } from "../../lib/retry.ts";
import { adminClient } from "../../lib/serverAuth.ts";

export const dynamic = "force-dynamic";

type Session = { id: string; currency: string };
const withOpen = (r: Response) => {
  for (const [k, v] of Object.entries(OPEN)) r.headers.set(k, v);
  r.headers.set("Access-Control-Expose-Headers", "WWW-Authenticate");
  return r;
};
const signIn = () =>
  withOpen(bearerAuthChallengeResponse(new OAuthError(OAuthErrorCode.InvalidToken, "Connect PulseARR to continue"), { requiredScopes: [SCOPE], resourceMetadataUrl: `${appUrl()}/.well-known/oauth-protected-resource/mcp` }));

const handler = createMcpHandler(
  (ctx) => {
    const { read, currency } = ctx.authInfo!.extra as { read: Read; currency: string };
    return pulseServer(read, currency);
  },
  { responseMode: "json", maxRequestBodySize: 100_000, maxSubscriptions: 1, onerror: (e) => console.error("MCP:", e.message) },
);

async function answer(request: Request) {
  const token = /^Bearer ([\w-]{43})$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return signIn();
  const db = adminClient();
  const hash = hashOf(token);
  const { data, error } = await retryResult(() => db.rpc("mcp_session", { p_token: hash }));
  if (error) {
    console.error("mcp_session failed:", error.message);
    return withOpen(Response.json({ error: "temporarily_unavailable" }, { status: 503 }));
  }
  if (!data) return signIn();
  const session = data as Session;
  if (!(await limit(`mcp:${session.id}`, 120, 60, db))) return withOpen(Response.json({ error: "Too many questions at once. Try again in a minute." }, { status: 429, headers: { "Retry-After": "60" } }));
  const read: Read = async (fn, args = {}) => {
    const r = await retryResult(() => db.rpc("mcp_read", { p_token: hash, p_fn: fn, p_args: args }));
    if (!r.error) return r.data;
    // Our own plain line ("Pick a shorter range"), raised on purpose.
    if (r.error.code === "P0001") throw new ToolError(r.error.message);
    throw new Error(r.error.message);
  };
  return withOpen(await handler.fetch(request, { authInfo: { token: "", clientId: session.id, scopes: [SCOPE], extra: { read, currency: session.currency } } }));
}

export { answer as DELETE, answer as GET, answer as POST };
export const OPTIONS = preflight("GET, POST, DELETE, OPTIONS");
