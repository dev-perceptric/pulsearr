"use client";

import { useState } from "react";
import { Link } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { setCompanies } from "@/components/companies";
import { askConfirm } from "@/components/Dialogs";
import { Figure } from "@/components/Figure";
import { ArrowRight, Building, External, Globe, Plus, Radar, Refresh, Trash } from "@/components/Icons";
import { SiteIcon } from "@/components/Marks";
import { rpcWrite } from "@/components/rpcWrite";
import { ART, SettingsSection, SettingsTop } from "@/components/SettingsSection";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { announceChange, Badge, Button, buttonClass, CopyButton, Empty, ErrorNote, IconButton, Loading, Switch } from "@/components/ui";
import { usePlan } from "@/components/usePlan";
import { Snippet } from "@/components/InstallGuide";
import { agentPrompt, snippets } from "@/components/installGuides";
import { siteStatus, type Site } from "@/components/visitorState";
import { useSites } from "@/components/visitors";
import { fmtAgo, fmtNum } from "@/lib/format";
import { hasCompanies } from "@/lib/planStatus";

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

  const seen = data?.map((s) => s.last_event_at ?? "").sort().at(-1);
  return (
    <>
      {data?.length ? (
        <SettingsTop
          title={data.length === 1 ? data[0]!.domain : `${fmtNum(data.length)} websites`}
          line={seen ? `Last event ${fmtAgo(seen)}` : "Waiting for the first visit"}
          art={<Figure kind="laptop" className={ART} />}
        />
      ) : null}
      <SettingsSection
        icon={Globe}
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
      {data?.length ? <CompaniesSwitch admin={admin} /> : null}
    </>
  );
}

/** Whether to name the companies that visit, and whether in Europe too. */
function CompaniesSwitch({ admin }: { admin: boolean }) {
  const { sb, workspace } = useShell();
  const { status } = usePlan();
  const [busy, setBusy] = useState(false);
  if (!status || !hasCompanies(status)) return null;
  const save = async (to: { on: boolean; europe: boolean }) => {
    setBusy(true);
    await setCompanies(sb, workspace.id, to, status);
    setBusy(false);
  };
  const rows = [
    { label: "Name the companies that visit", Icon: Radar, on: status.on, to: { on: !status.on, europe: false } },
    ...(status.on ? [{ label: "Visitors in the EU, the UK and Switzerland too", Icon: Globe, on: status.europe, to: { on: true, europe: !status.europe } }] : []),
  ];
  return (
    <SettingsSection icon={Building} title="Companies" sub="Looked up with MoltSets, from the network a visitor comes from">
      <ul className="card">
        {rows.map((r) => (
          <li key={r.label} className="flex min-h-12 items-center gap-4 border-b border-line px-4 py-3 last:border-b-0 md:px-5">
            <r.Icon className={`transition-colors duration-[var(--dur-panel)] ${r.on ? "text-brand" : "text-muted"}`} />
            <span className="min-w-0 flex-1 wrap-break-word">{r.label}</span>
            <Switch label={r.label} on={r.on} disabled={!admin || busy} onChange={() => void save(r.to)} />
          </li>
        ))}
      </ul>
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
        <span className="ml-auto flex flex-wrap items-center gap-2">
          {admin && !s.last_event_at ? (
            <Link href={`/setup/website?step=script&site=${s.id}`} className={buttonClass()}>
              Finish setup
              <ArrowRight size={16} />
            </Link>
          ) : null}
          {s.last_event_at ? (
            <a href={`https://${s.domain}/?pulsearr=ignore`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>
              Leave out my visits
              <External size={16} />
            </a>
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
      {open ? (
        <>
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 md:px-5">
            <span className="min-w-0 flex-1 font-medium">Prompt for an AI agent</span>
            <CopyButton text={agentPrompt({ app: origin, key: s.key, domain: s.domain })} label="Copy the prompt" />
            {admin && s.last_event_at ? (
              <Link href={`/setup/website?step=script&site=${s.id}`} className={buttonClass("secondary")}>
                Step-by-step guide
              </Link>
            ) : null}
          </div>
          {snippets({ app: origin, key: s.key }).map((x) => (
            <div key={x.label} className="border-t border-line px-4 py-4 md:px-5">
              <Snippet {...x} />
            </div>
          ))}
        </>
      ) : null}
    </li>
  );
}
