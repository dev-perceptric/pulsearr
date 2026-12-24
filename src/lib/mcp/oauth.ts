import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

// How an AI app connects to the MCP server (docs/mcp.md): OAuth 2.1 with PKCE for public apps, which register themselves.
// Pure, so it's tested without a server or a database. The database keeps hashes only (017_mcp.sql).

export const SCOPE = "read";
export const MCP_PATH = "/mcp";
export const hashOf = (secret: string) => createHash("sha256").update(secret).digest("hex");
export const newSecret = () => randomBytes(32).toString("base64url");
/** What the challenge must be for this verifier (S256). */
export const challengeOf = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

export const resourceMetadata = (app: string) => ({
  resource: `${app}${MCP_PATH}`,
  authorization_servers: [app],
  scopes_supported: [SCOPE],
  bearer_methods_supported: ["header"],
  resource_name: "PulseARR",
});
export const serverMetadata = (app: string) => ({
  issuer: app,
  authorization_endpoint: `${app}/connect`,
  token_endpoint: `${app}/api/mcp/token`,
  registration_endpoint: `${app}/api/mcp/register`,
  revocation_endpoint: `${app}/api/mcp/revoke`,
  scopes_supported: [SCOPE],
  response_types_supported: ["code"],
  response_modes_supported: ["query"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  token_endpoint_auth_methods_supported: ["none"],
  revocation_endpoint_auth_methods_supported: ["none"],
  code_challenge_methods_supported: ["S256"],
  authorization_response_iss_parameter_supported: true,
});

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);
const urlOf = (v: string) => {
  try {
    return new URL(v);
  } catch {
    return null;
  }
};
export const onThisComputer = (uri: string) => LOOPBACK.has(urlOf(uri)?.hostname ?? "");
/** An address an app may be sent back to: a secure website, or a program on the person's own computer. */
export function goodRedirect(uri: string): boolean {
  const u = urlOf(uri);
  if (!u || uri.length > 500 || u.hash || u.username || u.password) return false;
  return u.protocol === "https:" || (u.protocol === "http:" && LOOPBACK.has(u.hostname));
}
/** The same address as one that was registered. A program picks a new port each time, so its port doesn't count (RFC 8252). */
export function sameRedirect(registered: readonly string[], uri: string): boolean {
  if (registered.includes(uri)) return true;
  const u = urlOf(uri);
  if (!u || u.protocol !== "http:" || !onThisComputer(uri) || !goodRedirect(uri)) return false;
  return registered.some((r) => {
    const x = urlOf(r);
    return x?.protocol === "http:" && x.hostname === u.hostname && x.pathname === u.pathname && x.search === u.search;
  });
}

/** A name an app gave itself, as one short line. Control and direction marks could make it read as something else. */
const cleanName = (s: string) => s.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 80);
const Registration = z.object({
  client_name: z.string().max(500).optional().catch(undefined),
  redirect_uris: z.array(z.string().refine(goodRedirect)).min(1).max(10),
});
export function readRegistration(body: unknown): { name: string; uris: string[] } | null {
  const r = Registration.safeParse(body);
  return r.success ? { name: cleanName(r.data.client_name ?? "") || "An app without a name", uris: r.data.redirect_uris } : null;
}

export const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
const sameResource = (v: string, app: string) => v.replace(/\/$/, "") === `${app}${MCP_PATH}`;

export type App = { id: string; name: string; redirect_uris: string[] };
export type Ask = { client: string; uri: string; challenge: string; state: string | null };
export type AskResult = { ask: Ask } | { error: "app" | "address" } | { back: string };

/** Where the person goes after answering, with who answered (`iss`), so an app can't be handed another server's code. */
export function backTo(uri: string, app: string, state: string | null, answer: Record<string, string>): string {
  const u = new URL(uri);
  for (const [k, v] of Object.entries({ ...answer, ...(state === null ? {} : { state }), iss: app })) u.searchParams.set(k, v);
  return u.toString();
}

/** What an app asks for. A wrong app or address is shown to the person and never followed; the rest goes back to the app. */
export function readAsk(q: Record<string, unknown>, client: App | null, app: string): AskResult {
  const text = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : "");
  if (!client || client.id !== q.client_id) return { error: "app" };
  const uri = text("redirect_uri");
  if (!sameRedirect(client.redirect_uris, uri)) return { error: "address" };
  const state = typeof q.state === "string" && q.state.length <= 2000 ? q.state : null;
  const no = (error: string) => ({ back: backTo(uri, app, state, { error }) });
  if (text("response_type") !== "code") return no("unsupported_response_type");
  if (!/^[\w-]{43}$/.test(text("code_challenge")) || text("code_challenge_method") !== "S256") return no("invalid_request");
  if (text("resource") && !sameResource(text("resource"), app)) return no("invalid_target");
  return { ask: { client: client.id, uri, challenge: text("code_challenge"), state } };
}

export type TokenAsk = { client: string; code: string; verifier: string; uri: string } | { client: string; refresh: string };
/** A request to the token address, or the OAuth error to answer it with. */
export function readTokenAsk(form: URLSearchParams, app: string): TokenAsk | { error: string } {
  const get = (k: string) => (form.getAll(k).length === 1 ? form.get(k)! : "");
  const client = get("client_id");
  if (!isId(client)) return { error: "invalid_client" };
  if (get("resource") && !sameResource(get("resource"), app)) return { error: "invalid_target" };
  if (get("grant_type") === "refresh_token") return get("refresh_token") ? { client, refresh: get("refresh_token") } : { error: "invalid_request" };
  if (get("grant_type") !== "authorization_code") return { error: "unsupported_grant_type" };
  const verifier = get("code_verifier");
  if (!get("code") || !get("redirect_uri") || !/^[\w.~-]{43,128}$/.test(verifier)) return { error: "invalid_request" };
  return { client, code: get("code"), verifier, uri: get("redirect_uri") };
}
