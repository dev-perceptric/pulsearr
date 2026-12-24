import "server-only";

/** Any website may ask these addresses: nothing here reads a cookie, and a token is needed for anything private. */
export const OPEN = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
export const preflight = (methods: string) => () =>
  new Response(null, { status: 204, headers: { ...OPEN, "Access-Control-Allow-Methods": methods, "Access-Control-Allow-Headers": "Authorization, Content-Type, Mcp-Protocol-Version, Mcp-Method, Mcp-Name", "Access-Control-Max-Age": "86400" } });
export const oauthError = (error: string, status = 400) => Response.json({ error }, { status, headers: OPEN });
