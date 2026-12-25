"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { Figure } from "@/components/Figure";
import { LogOut, Mail, Refresh } from "@/components/Icons";
import { ART, SettingsSection, SettingsTop } from "@/components/SettingsSection";
import { notify } from "@/components/Undo";
import { Button, Email, ErrorNote, Loading, must, Switch, useLoad } from "@/components/ui";
import { retryResult } from "@/lib/retry";

export function AccountSettings() {
  const { user, signOut } = useShell();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <SettingsTop title={<Email>{user.email ?? ""}</Email>} line="The address you sign in with" art={<Figure kind="padlock" className={ART} />} />
      <WeeklyEmail />
      <SettingsSection
        icon={LogOut}
        title="Sign out"
        sub="Ends your session on this browser"
        action={
          <Button
            variant="secondary"
            busy={busy}
            onClick={async () => {
              setBusy(true);
              await signOut();
            }}
          >
            <LogOut size={16} />
            Sign out
          </Button>
        }
      />
    </>
  );
}

/** Your own weekly email, on or off for each workspace you're in. */
function WeeklyEmail() {
  const { sb, user, workspaces } = useShell();
  // What was just switched shows at once, over what was read.
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const { data, error, reload } = useLoad(
    async () => Object.fromEntries((must(await retryResult(() => sb.from("workspace_members").select("workspace_id, weekly_email").eq("user_id", user.id))) as { workspace_id: string; weekly_email: boolean }[]).map((m) => [m.workspace_id, m.weekly_email])),
    user.id,
  );

  async function save(ws: string, on: boolean) {
    setBusy(ws);
    setPicked((p) => ({ ...p, [ws]: on }));
    const { error: failed } = await retryResult(() => sb.rpc("set_weekly_email", { p_ws: ws, p_on: on }));
    setBusy(null);
    if (!failed) return;
    setPicked((p) => ({ ...p, [ws]: !on }));
    notify("Couldn't save that.", { label: "Retry", run: () => void save(ws, on) });
  }

  return (
    <SettingsSection icon={Mail} title="Weekly email" sub="Every Monday: your MRR, what moved it, who left and where new customers came from">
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
        <ul className="card">
          {workspaces.map((w) => (
            <li key={w.id} className="flex min-h-12 items-center gap-4 border-b border-line px-4 py-3 last:border-b-0 md:px-5">
              <span className="min-w-0 flex-1 wrap-break-word">{w.name}</span>
              <Switch label={`Weekly email for ${w.name}`} on={picked[w.id] ?? data[w.id] ?? true} disabled={busy === w.id} onChange={(on) => void save(w.id, on)} />
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
