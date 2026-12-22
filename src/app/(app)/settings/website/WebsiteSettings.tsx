"use client";

import { useState } from "react";
import { Link } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { askConfirm } from "@/components/Dialogs";
import { ArrowRight, Plus, Refresh, Trash } from "@/components/Icons";
import { SiteIcon } from "@/components/Marks";
import { rpcWrite } from "@/components/rpcWrite";
import { SettingsSection } from "@/components/SettingsSection";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { announceChange, Badge, Button, buttonClass, CopyButton, Empty, ErrorNote, IconButton, Loading } from "@/components/ui";
import { siteStatus, snippets, type Site } from "@/components/visitorState";
import { useSites } from "@/components/visitors";
import { fmtAgo } from "@/lib/format";

// Settings → Website: the websites whose visitors this workspace sees, whether each is sending, its code to copy, and
// delete. Adding one has its own setup (/setup/website).

export function WebsiteSettings() {
  const { sb, workspace } = useShell();
  const { data, error, reload } = useSites(sb, workspace.id);
  const admin = isAdmin(workspace.role);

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
        admin && data?.length ? (
          <Link href="/setup/website" className={buttonClass()}>
            <Plus size={16} />
            Add website
          </Link>
        ) : undefined
      }
    >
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
      ) : !data.length ? (
        <div className="card">
          <Empty
            compact
            scene="site"
            title="No website added"
            action={
              admin ? (
                <Link href="/setup/website" className={buttonClass()}>
                  <Plus size={16} />
                  Add website
                </Link>
              ) : undefined
            }
          >
            {admin ? "Add yours to see who visits." : "Ask an owner or admin to add one."}
          </Empty>
        </div>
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
  const [open, setOpen] = useState(false);
  const status = siteStatus(s);
  return (
    <li className="card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:px-5">
        <SiteIcon domain={s.domain} size={20} />
        <span className="min-w-0 text-body font-medium wrap-anywhere text-ink">{s.domain}</span>
        <Badge tone={status.tone}>{status.label}</Badge>
        {s.last_event_at ? <span className="num text-small text-muted">{fmtAgo(s.last_event_at)}</span> : null}
        <span className="ml-auto flex items-center gap-1">
          {admin && !s.last_event_at ? (
            <Link href={`/setup/website?step=script&site=${s.id}`} className={buttonClass()}>
              Finish setup
              <ArrowRight size={16} />
            </Link>
          ) : null}
          <Button variant="secondary" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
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
            <div key={x.label} className="border-t border-line px-4 py-4 md:px-5">
              <div className="mb-2 flex items-center gap-2">
                <span className="min-w-0 flex-1 font-medium">{x.label}</span>
                <CopyButton text={x.code} />
              </div>
              <pre className="rounded-md bg-paper p-3 font-mono text-small whitespace-pre-wrap wrap-anywhere text-ink">{x.code}</pre>
            </div>
          ))
        : null}
    </li>
  );
}
