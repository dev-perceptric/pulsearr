"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { askConfirm, askText } from "@/components/Dialogs";
import { Plus, Trash } from "@/components/Icons";
import { rpcWrite } from "@/components/rpcWrite";
import { SettingsSection } from "@/components/SettingsLayout";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { announceChange, Badge, Button, CopyButton, ErrorNote, IconButton, Loading } from "@/components/ui";
import { siteStatus, snippets, type Site } from "@/components/visitorState";
import { useSites } from "@/components/visitors";
import { fmtAgo } from "@/lib/format";

// Settings → Website: the websites whose visitors this workspace sees, whether each is sending, its code to copy, and
// delete.

export function WebsiteSettings() {
  const { sb, workspace } = useShell();
  const { data, error, reload } = useSites(sb, workspace.id);
  const admin = isAdmin(workspace.role);

  async function add(domain?: string) {
    const d = domain ?? (await askText("Add website", { placeholder: "example.com", ok: "Add" }));
    if (!d?.trim()) return;
    const r = await rpcWrite(sb, "create_site", { p_ws: workspace.id, p_domain: d });
    if (!r.ok) return notify(r.hiccup ? "Couldn't add it." : r.message, { label: "Retry", run: () => void add(r.hiccup ? d : undefined) });
    reload();
    announceChange();
  }

  async function remove(s: Site) {
    const ok = await askConfirm(`Delete ${s.domain}?`, { body: "Every visitor and visit from this website is deleted.", ok: "Delete", danger: true });
    if (!ok) return;
    const r = await rpcWrite(sb, "delete_site", { p_site: s.id });
    if (!r.ok) return notify(r.hiccup ? "Couldn't delete it." : r.message, { label: "Retry", run: () => void remove(s) });
    reload();
    announceChange();
    notify(`${s.domain} deleted`);
  }

  return (
    <SettingsSection
      title="Website"
      sub="Where visitors are identified"
      action={
        admin ? (
          <Button onClick={() => void add()}>
            <Plus size={16} />
            Add website
          </Button>
        ) : undefined
      }
    >
      {!data ? (
        error ? (
          <div className="space-y-3">
            <ErrorNote message={error} />
            <Button variant="secondary" onClick={reload}>
              Retry
            </Button>
          </div>
        ) : (
          <Loading />
        )
      ) : !data.length ? (
        <p className="border border-line px-6 py-8 text-[14px] text-muted">{admin ? "No website added" : "No website added. Ask an owner or admin to add one."}</p>
      ) : (
        <ul className="space-y-6">
          {data.map((s) => (
            <SiteCard key={s.id} s={s} admin={admin} onDelete={() => void remove(s)} />
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}

function SiteCard({ s, admin, onDelete }: { s: Site; admin: boolean; onDelete: () => void }) {
  const [origin] = useState(() => (typeof window === "undefined" ? "" : window.location.origin));
  const [open, setOpen] = useState(!s.last_event_at);
  const status = siteStatus(s);
  return (
    <li className="border border-line">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-6 py-4">
        <span className="min-w-0 text-[14px] leading-5 font-medium wrap-anywhere text-ink">{s.domain}</span>
        <Badge tone={status.tone}>{status.label}</Badge>
        {s.last_event_at ? <span className="num text-[12px] leading-4 text-muted">{fmtAgo(s.last_event_at)}</span> : null}
        <span className="ml-auto flex items-center gap-1">
          <Button variant="secondary" small onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            {open ? "Hide code" : "Show code"}
          </Button>
          {admin ? (
            <IconButton label={`Delete ${s.domain}`} align="end" onClick={onDelete}>
              <Trash size={16} />
            </IconButton>
          ) : null}
        </span>
      </div>
      {open
        ? snippets(origin, s.key).map((x) => (
            <div key={x.label} className="border-t border-line px-6 py-4">
              <div className="mb-2 flex items-center gap-2">
                <span className="min-w-0 flex-1 text-[13px] leading-[18px] text-ink">{x.label}</span>
                <CopyButton text={x.code} />
              </div>
              <pre className="bg-paper p-3 font-mono text-[12px] leading-[18px] whitespace-pre-wrap wrap-anywhere text-ink">{x.code}</pre>
            </div>
          ))
        : null}
    </li>
  );
}
