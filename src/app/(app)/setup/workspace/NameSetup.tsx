"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { Building } from "@/components/Icons";
import { rpcWrite } from "@/components/rpcWrite";
import { Setup, SetupDone, useStep } from "@/components/Setup";
import { UNNAMED } from "@/components/setupState";
import { notify } from "@/components/Undo";
import { Field, Input } from "@/components/ui";

// Name your workspace: the name the team and its invites see.

export function NameSetup() {
  const { sb, workspace, refreshBoot } = useShell();
  const [query, go] = useStep("/setup/workspace");
  const [name, setName] = useState(workspace.name === UNNAMED ? "" : workspace.name);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const trimmed = name.trim();

  async function save() {
    setBusy(true);
    setError("");
    const r = trimmed === workspace.name ? { ok: true as const } : await rpcWrite(sb, "rename_workspace", { p_ws: workspace.id, p_name: trimmed });
    if (r.ok) await refreshBoot().catch(() => {});
    setBusy(false);
    if (!r.ok) return r.hiccup ? notify("Couldn't save the name.", { label: "Retry", run: () => void save() }) : setError(r.message);
    go("done");
  }
  if (query.get("step") === "done") return <SetupDone id="name" title={`Welcome to ${workspace.name}`} scene="hello" />;
  return (
    <Setup title="Name your workspace" lead="Your team sees it, and so do the people you invite." scene="hello" next={{ label: "Save name", run: () => void save(), busy, disabled: !trimmed }}>
      <Field label="Workspace name" error={error}>
        <Input
          autoFocus
          icon={<Building size={16} />}
          maxLength={80}
          aria-label="Workspace name"
          aria-invalid={error ? true : undefined}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
          placeholder="Acme"
        />
      </Field>
    </Setup>
  );
}
