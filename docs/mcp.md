# MCP server

People connect Claude, ChatGPT or another AI app to PulseARR and ask about their numbers. The address is `https://app.pulsearr.com/mcp`. It is read-only, and one connection reads one workspace.

## Connecting

1. The app calls `/mcp`, gets a 401, and finds our sign-in from `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`.
2. It registers itself (`/api/mcp/register`) and sends the person to `/connect`, where they sign in, pick a workspace and select Allow.
3. It trades the code for tokens (`/api/mcp/token`), using PKCE. Access tokens last an hour. Refresh tokens last 60 days and are replaced each time.

Settings, AI apps lists the connections and ends them. Owners and admins see everyone's. A person who leaves the workspace loses theirs at once.

## Where things are

| What | Where |
|---|---|
| Tables and tokens | `supabase/migrations/017_mcp.sql` |
| The reads (`mcp_read`) | `supabase/migrations/028_mcp_links.sql` |
| Rules for a request to connect | `src/lib/mcp/oauth.ts` |
| The tools | `src/lib/mcp/tools.ts` |
| The server | `src/app/mcp/route.ts` |
| How to connect, for customers | `homepage/mcp.ts` (pulsearr.com/mcp/) |

## The directories

Claude's and ChatGPT's directories read each tool's words. A description says what the tool reads, names and emails included, and never tells the AI what to do. `tests/mcp.test.ts` checks it. A new tool goes in the table on pulsearr.com/mcp/ (`tests/mcp-page.test.ts`), and anything new it reads goes in the privacy policy's clause on AI apps.

## Rules

- Tokens and codes are stored as SHA-256 hashes only.
- `mcp_read` takes the workspace from the connection, never from the caller, and runs only the reads it names. A new tool needs its read added there.
- Company names stay out: the supplier's terms don't let them be passed on.
- Limits: 120 calls a minute for a connection. Registering is limited to 300 an hour for an address.

## Running cost

$0 at Beta and $0 at Growth. The person's own AI app pays for the AI. Calls run on the server we already have, and the package (`@modelcontextprotocol/server`, Apache-2.0) is free.
