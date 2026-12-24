import { appUrl } from "../../../../lib/env.ts";
import { OPEN, preflight } from "../../../../lib/mcp/http.ts";
import { resourceMetadata } from "../../../../lib/mcp/oauth.ts";

export const dynamic = "force-dynamic";
// Also answers with the server's path at the end (/mcp), where some apps look first.
export const GET = () => Response.json(resourceMetadata(appUrl()), { headers: OPEN });
export const OPTIONS = preflight("GET, OPTIONS");
