import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NotReady } from "@/components/AuthPage";
import { appUrl } from "@/lib/env";
import { isId, onThisComputer, readAsk, type App } from "@/lib/mcp/oauth";
import { retryResult } from "@/lib/retry";
import { adminClient } from "@/lib/serverAuth";
import { clientConfig } from "../../_lib/config";
import { Connect, WrongRequest } from "./Connect";

// Where an AI app sends someone to say yes (docs/mcp.md). A request that isn't right is never followed anywhere.
export const metadata: Metadata = { title: "Connect an AI app", robots: { index: false }, referrer: "no-referrer" };

export default async function ConnectPage({ searchParams }: { searchParams: Promise<Record<string, unknown>> }) {
  const [config, q] = [await clientConfig(), await searchParams];
  if (!config) return <NotReady />;
  const found = isId(q.client_id) ? await retryResult(() => adminClient().rpc("mcp_client", { p_client: q.client_id })) : null;
  if (found?.error) {
    console.error("mcp_client failed:", found.error.message);
    return <NotReady />;
  }
  const app = (found?.data ?? null) as App | null;
  const r = readAsk(q, app, appUrl());
  if ("back" in r) redirect(r.back);
  if ("error" in r) return <WrongRequest />;
  const ask = Object.fromEntries(["client_id", "redirect_uri", "response_type", "code_challenge", "code_challenge_method", "resource", "state"].flatMap((k) => (typeof q[k] === "string" ? [[k, q[k]]] : []))) as Record<string, string>;
  return <Connect config={config} ask={ask} name={app!.name} host={onThisComputer(r.ask.uri) ? null : new URL(r.ask.uri).host} />;
}
