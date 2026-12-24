"use client";

import { Link, useRouter } from "@/components/AppLink";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { loadCompany } from "@/components/companies";
import { companyName, placeText, sizeText, stageOf, type CompanyProfileView } from "@/components/companyState";
import { Critter } from "@/components/Critter";
import { aliasOf } from "@/components/critters";
import { askConfirm } from "@/components/Dialogs";
import { Bell, Check, External, Refresh, Trash } from "@/components/Icons";
import { SourceIcon, StripeLogo } from "@/components/Marks";
import { wholeMoney } from "@/components/overviewState";
import { useSources } from "@/components/revenue";
import { rpcWrite } from "@/components/rpcWrite";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { announceChange, Avatar, Badge, Button, CardHead, Empty, ErrorNote, IconButton, Loading, Page, Strip, StripNumber, useLoad, WIDE } from "@/components/ui";
import { isAnonymous, visitorName } from "@/components/visitorState";
import { fmtAgo, fmtDate, fmtNum } from "@/lib/format";

// One company (docs/plans.md): how close it is to buying and why, what its people read, and who came. Watching it sends
// you an email when it comes back.

export function CompanyScreen({ id }: { id: string }) {
  const { sb, workspace } = useShell();
  const router = useRouter();
  const load = useLoad(async () => ({ company: await loadCompany(sb, workspace.id, id) }), `${workspace.id}:${id}`, `company:${workspace.id}:${id}`);
  const [busy, setBusy] = useState(false);
  const c = load.data?.company ?? null;
  const name = c ? companyName(c) : "Company";
  const stage = c ? stageOf(c.score, c.customers.length) : null;

  async function watch(on: boolean) {
    if (busy) return;
    setBusy(true);
    const r = await rpcWrite(sb, "watch_company", { p_ws: workspace.id, p_id: id, p_on: on });
    setBusy(false);
    if (!r.ok) return notify(r.hiccup ? "Couldn't save that." : r.message, { label: "Retry", run: () => void watch(on) });
    load.set((d) => (d?.company ? { company: { ...d.company, watched: on } } : d));
    notify(on ? `We'll email you when ${name} comes back` : `Stopped watching ${name}`);
  }

  async function remove() {
    const ok = await askConfirm(`Delete ${name}?`, { body: "It leaves your list, and its visitors stay without a company. It's named again if someone new visits from it.", ok: "Delete", danger: true });
    if (!ok) return;
    const r = await rpcWrite(sb, "delete_company", { p_ws: workspace.id, p_id: id });
    if (!r.ok) return notify(r.hiccup ? "Couldn't delete it." : r.message, { label: "Retry", run: () => void remove() });
    announceChange();
    notify(`${name} deleted`);
    router.push("/companies");
  }

  return (
    <Page
      icon={c ? <Avatar label={name} size={32} square /> : undefined}
      title={name}
      crumbs={[{ label: "Companies", onClick: () => router.push("/companies") }]}
      badge={stage ? <Badge tone={stage.tone}>{stage.label}</Badge> : undefined}
      actions={
        c ? (
          <>
            <Button variant={c.watched ? "soft" : "secondary"} aria-pressed={c.watched} disabled={busy} onClick={() => void watch(!c.watched)}>
              {c.watched ? <Check size={16} /> : <Bell size={16} />}
              {c.watched ? "Watching" : "Watch"}
            </Button>
            {isAdmin(workspace.role) ? (
              <IconButton variant="secondary" label={`Delete ${name}`} align="end" onClick={() => void remove()}>
                <Trash size={16} />
              </IconButton>
            ) : null}
          </>
        ) : undefined
      }
    >
      {!load.data ? (
        load.error ? (
          <div className={`${WIDE} space-y-3`}>
            <ErrorNote message={load.error} />
            <Button variant="secondary" onClick={load.reload}>
              <Refresh size={16} />
              Retry
            </Button>
          </div>
        ) : (
          <Loading />
        )
      ) : !c ? (
        <Empty scene="bye" title="This company was deleted" />
      ) : (
        <div className={`${WIDE} card`}>
          <Strip label="Key numbers">
            <StripNumber label="Score out of 100" value={fmtNum(c.score)} />
            <StripNumber label="People" value={fmtNum(c.peopleCount)} />
            <StripNumber label="Visits" value={fmtNum(c.visits)} />
            <StripNumber label="Last seen" value={fmtDate(c.last_seen, { year: false })} />
          </Strip>
          <div className="grid lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="min-w-0">
              <Pages c={c} />
              <People c={c} />
            </div>
            <Facts c={c} />
          </div>
        </div>
      )}
    </Page>
  );
}

function Pages({ c }: { c: CompanyProfileView }) {
  const most = Math.max(1, ...c.pages.map((p) => p.views));
  return (
    <section aria-labelledby="pages">
      <CardHead id="pages" title="Pages they read" />
      {c.pages.length ? (
        <ul className="space-y-1 border-b border-line p-1 md:p-2">
          {c.pages.map((p) => (
            <li key={p.path} className="relative flex min-h-11 items-center gap-x-4 rounded-xs px-3 py-2">
              <span className="absolute inset-y-0 left-0 rounded-xs bg-brand-soft" style={{ width: `${(p.views / most) * 100}%` }} aria-hidden="true" />
              <span className="relative min-w-0 flex-1 wrap-anywhere text-ink">{p.path}</span>
              <span className="num relative flex shrink-0 flex-col items-end text-muted sm:flex-row sm:items-center sm:gap-4">
                {p.views === 1 ? "Once" : `${fmtNum(p.views)} times`}
                <span className="text-right text-small sm:w-24">{fmtAgo(p.last_seen)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty compact scene="quiet" title="No recent pages" />
      )}
    </section>
  );
}

function People({ c }: { c: CompanyProfileView }) {
  return (
    <section aria-labelledby="people">
      <CardHead id="people" title="Who came" />
      <ul>
        {c.people.map((p) => {
          const anon = isAnonymous(p);
          const name = visitorName(p);
          return (
            <li key={p.id} className="border-b border-line last:border-b-0">
              <Link href={`/visitors/${p.id}`} className="row-hover flex min-h-12 items-center gap-3 px-4 py-2 md:px-5">
                {anon ? <Critter who={aliasOf(p.id)} /> : <Avatar label={name} size={32} />}
                <span className="min-w-0 flex-1">
                  <span className={`block font-medium wrap-anywhere ${anon ? "text-muted" : "text-ink"}`}>{name}</span>
                  <span className="flex flex-wrap items-center gap-x-3 text-small text-muted">
                    <span className="flex min-w-0 items-center gap-2">
                      <SourceIcon label={p.source} size={16} />
                      <span className="min-w-0 wrap-anywhere">{p.source}</span>
                    </span>
                    <span className="num">{p.pageviews === 1 ? "1 page" : `${fmtNum(p.pageviews)} pages`}</span>
                  </span>
                </span>
                <span className="num text-small text-muted">{fmtAgo(p.last_seen)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Facts({ c }: { c: CompanyProfileView }) {
  const { sb, workspace } = useShell();
  const currency = (useSources(sb, workspace.id).data?.currency ?? "usd").toUpperCase();
  const facts: [string, React.ReactNode][] = [
    [
      "Website",
      <a key="w" href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-xs font-medium wrap-anywhere text-brand hover:underline">
        {c.domain}
        <External size={16} />
      </a>,
    ],
    ["Industry", c.industry],
    ["Size", sizeText(c.size)],
    ["Based in", placeText(c)],
    ["First source", c.source],
    ["First seen", fmtDate(c.first_seen)],
  ];
  return (
    <div className="min-w-0 border-line max-lg:border-t lg:border-l">
      <CardHead title="Why this score" />
      {c.reasons.length ? (
        <ul className="space-y-3 px-4 py-4 md:px-5">
          {c.reasons.map((r) => (
            <li key={r.rule} className="flex items-baseline gap-3">
              <span className="min-w-0 flex-1 wrap-break-word">
                {r.label}
                {r.times > 1 && r.rule !== "people" ? <span className="num text-muted">, {fmtNum(r.times)} times</span> : null}
              </span>
              <span className="num font-medium text-ink">+{r.points}</span>
            </li>
          ))}
          <li className="text-small text-muted">Points halve every 14 days, so recent visits count most.</li>
        </ul>
      ) : (
        <p className="px-4 py-4 text-muted md:px-5">Nothing in the last 90 days.</p>
      )}
      <div className="border-t border-line">
        <CardHead title="Details" />
        <dl className="space-y-3 px-4 py-4 md:px-5">
          {facts
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="grid grid-cols-[120px_minmax(0,1fr)] gap-3">
                <dt className="text-muted">{k}</dt>
                <dd className="min-w-0 wrap-anywhere text-ink">{v}</dd>
              </div>
            ))}
        </dl>
      </div>
      {c.customers.length ? (
        <div className="border-t border-line">
          <CardHead title={c.customers.length > 1 ? "Stripe customers" : "Stripe customer"}>
            <StripeLogo />
          </CardHead>
          <ul className="space-y-3 px-4 py-4 md:px-5">
            {c.customers.map((k) => (
              <li key={k.customer_id} className="flex flex-wrap items-baseline gap-x-3">
                <span className="min-w-0 flex-1 wrap-anywhere text-ink">{k.name ?? k.email ?? k.customer_id}</span>
                <span className="num font-semibold text-ink">{wholeMoney(k.mrr, currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
