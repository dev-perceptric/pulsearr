"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { askConfirm } from "@/components/Dialogs";
import { Figure } from "@/components/Figure";
import { Bot, Plug, Refresh, Trash } from "@/components/Icons";
import { Snippet, Steps } from "@/components/InstallGuide";
import type { GuideStep } from "@/components/installGuides";
import { rpcWrite } from "@/components/rpcWrite";
import { ART, SettingsSection, SettingsTop } from "@/components/SettingsSection";
import { notify } from "@/components/Undo";
import { Badge, Button, buttonClass, Email, ErrorNote, IconButton, Loading, Segmented, useLoad } from "@/components/ui";
import { fmtAgo, fmtDate, fmtNum } from "@/lib/format";
import { retryResult } from "@/lib/retry";

// Settings → AI apps: the MCP server's address, how to add it, and what's connected (docs/mcp.md). The steps were checked
// against each app's own help on December 24, 2026.

type App = { id: string; name: string; email: string; mine: boolean; created_at: string; last_used_at: string | null };
type Place = "claude" | "chatgpt" | "code" | "other";

const ASK: GuideStep = { do: "Ask something, such as **Which channel brought in the most new MRR this month?**" };
const GUIDE: Record<Place, { open?: [label: string, href: string]; steps: GuideStep[] }> = {
  claude: {
    open: ["Open Claude", "https://claude.ai/customize/connectors"],
    steps: [
      { do: "In Claude’s connectors, select **Add**, then **Add custom connector**." },
      { do: "Paste the address above, then select **Continue** and **Add**.", why: "Claude fills in the rest. On a Team or Enterprise plan, an owner adds it first." },
      { do: "Select **Connect**, then **Allow** when PulseARR opens." },
      ASK,
    ],
  },
  chatgpt: {
    open: ["Open ChatGPT", "https://chatgpt.com/plugins"],
    steps: [
      { do: "In ChatGPT’s plugins, select the plus button, then **Add custom MCP server**.", why: "If it isn’t there, your plan or your workspace’s admin may not allow it." },
      { do: "Name it PulseARR and paste the address above." },
      { do: "Choose **OAuth** to sign in, then select **Create as a plugin**." },
      { do: "Select **Allow** when PulseARR opens." },
      { ...ASK, why: "Type @ in a new chat to pick PulseARR." },
    ],
  },
  code: { steps: [{ do: "Run the command above in a terminal." }, { do: "In Claude Code, type `/mcp`, pick **pulsearr** and sign in." }, { do: "Select **Allow** when PulseARR opens." }, ASK] },
  other: {
    steps: [
      { do: "Find where your app adds a **remote MCP server**.", why: "It may be under connectors, tools or integrations. Any app that can sign in with OAuth works." },
      { do: "Paste the address above. There’s no key to fill in." },
      { do: "Sign in and select **Allow** when PulseARR opens." },
      ASK,
    ],
  },
};

export function AiSettings({ address }: { address: string }) {
  const { sb, workspace } = useShell();
  const [place, setPlace] = useState<Place>("claude");
  const { data, error, reload } = useLoad(
    async () => {
      const r = await retryResult(() => sb.rpc("mcp_apps", { p_ws: workspace.id }));
      if (r.error) throw r.error;
      return (r.data ?? []) as App[];
    },
    workspace.id,
    `mcp:${workspace.id}`,
  );

  async function disconnect(a: App) {
    const r = await rpcWrite(sb, "mcp_disconnect", { p_id: a.id });
    if (!r.ok) return notify(r.hiccup ? "Couldn't disconnect it." : r.message, r.hiccup ? { label: "Retry", run: () => void disconnect(a) } : undefined);
    reload();
    notify(`${a.name} disconnected`);
  }

  const guide = GUIDE[place];
  return (
    <>
      <SettingsTop title="Ask your AI about your numbers" line="Connect Claude, ChatGPT or another AI app to PulseARR. It can read, and it can’t change anything." art={<Figure kind="terminal" className={ART} />} />
      <SettingsSection icon={Plug} title="Connect an app" sub="Add PulseARR once, then ask in your own words">
        <div className="card space-y-6 p-4 md:p-5">
          <Segmented
            label="AI app"
            value={place}
            onChange={setPlace}
            options={[
              { value: "claude", label: "Claude" },
              { value: "chatgpt", label: "ChatGPT" },
              { value: "code", label: "Claude Code" },
              { value: "other", label: "Another app" },
            ]}
          />
          <Snippet label={place === "code" ? "Command" : "PulseARR’s MCP address"} code={place === "code" ? `claude mcp add --transport http pulsearr ${address}` : address} />
          <Steps of={guide.steps} />
          {guide.open ? (
            <a className={buttonClass("secondary")} href={guide.open[1]} target="_blank" rel="noopener noreferrer">
              {guide.open[0]}
            </a>
          ) : null}
        </div>
      </SettingsSection>
      {data?.length || !data ? (
        <SettingsSection icon={Bot} title="Connected apps" sub={data ? (data.length === 1 ? "1 app can read this workspace" : `${fmtNum(data.length)} apps can read this workspace`) : undefined}>
          {!data ? (
            error ? (
              <div className="space-y-3">
                <ErrorNote message={error} />
                <Button variant="secondary" onClick={reload}>
                  <Refresh size={16} />
                  Retry
                </Button>
              </div>
            ) : (
              <Loading />
            )
          ) : (
            <ul className="card" aria-label="Connected apps">
              {data.map((a) => (
                <li key={a.id} className="flex items-center gap-3 border-b border-line py-3 pr-2 pl-4 last:border-b-0 md:pr-3 md:pl-5">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 wrap-anywhere text-ink">{a.name}</span>
                      {a.mine ? <Badge>You</Badge> : null}
                    </p>
                    <p className="text-small wrap-anywhere text-muted">
                      {a.mine ? null : (
                        <>
                          <Email>{a.email}</Email>,{" "}
                        </>
                      )}
                      {a.last_used_at ? `last used ${fmtAgo(a.last_used_at)}` : `connected ${fmtDate(a.created_at)}`}
                    </p>
                  </div>
                  <IconButton
                    label={`Disconnect ${a.name}`}
                    align="end"
                    onClick={async () => {
                      if (await askConfirm(`Disconnect ${a.name}?`, { body: "It can’t read this workspace anymore. What it read before stays in that app.", ok: "Disconnect", danger: true })) await disconnect(a);
                    }}
                  >
                    <Trash size={16} />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </SettingsSection>
      ) : null}
    </>
  );
}
