"use client";

import { useRouter } from "@/components/AppLink";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { valueLabel } from "@/components/breakdownState";
import { askConfirm } from "@/components/Dialogs";
import { HoverTip } from "@/components/Floating";
import { Activity, CalendarDays, ChevronDown, Clock, FileText, House, KeyRound, LinkIcon, Mail, Megaphone, Refresh, Send, Tag, Trash } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { DimIcon, EventIcon, MetricIcon, SiteIcon, SourceIcon, StripeLogo } from "@/components/Marks";
import { useSources } from "@/components/revenue";
import { rpcWrite } from "@/components/rpcWrite";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { announceChange, Avatar, Badge, Button, Empty, ErrorNote, Loading, Page, Stat, StatStrip, useLoad, WIDE } from "@/components/ui";
import { customerTag, MATCH_LABEL, visitorName, type Profile, type Step } from "@/components/visitorState";
import { JOURNEY_PAGE, loadJourney, loadProfile } from "@/components/visitors";
import { fmtAgo, fmtDate, fmtDateTime, fmtMoneyExact, fmtNum, fromMinor } from "@/lib/format";

// One visitor (docs/m7-visitors.md): who they are, where they first came from, their Stripe customer and how it was
// matched, and everything they did newest first, with Stripe's events in between.

export function VisitorScreen({ id }: { id: string }) {
  const { sb, workspace } = useShell();
  const router = useRouter();
  const currency = (useSources(sb, workspace.id).data?.currency ?? "usd").toUpperCase();
  const load = useLoad(async () => ({ profile: await loadProfile(sb, workspace.id, id), steps: await loadJourney(sb, workspace.id, id) }), `${workspace.id}:${id}`, `visitor:${workspace.id}:${id}`);
  const p = load.data?.profile ?? null;
  const name = p ? visitorName({ id: p.id, ...(p.person ?? { name: p.customers[0]?.name, email: p.customers[0]?.email }) }) : "Visitor";
  const tag = customerTag(p?.customers ?? []);

  async function remove() {
    const ok = await askConfirm(`Delete ${name}?`, { body: "Their visits are deleted from every browser. Stripe data stays.", ok: "Delete", danger: true });
    if (!ok) return;
    const r = await rpcWrite(sb, "delete_visitor", { p_ws: workspace.id, p_id: id });
    if (!r.ok) return notify(r.hiccup ? "Couldn't delete them." : r.message, { label: "Retry", run: () => void remove() });
    announceChange();
    notify(`${name} deleted`);
    router.push("/visitors");
  }

  return (
    <Page
      icon={p ? <Avatar label={p.person || p.customers.length ? name : "?"} size={36} /> : undefined}
      title={name}
      crumbs={[{ label: "Visitors", onClick: () => router.push("/visitors") }]}
      badge={p ? tag ? <Badge tone={tag.tone}>{tag.label}</Badge> : p.person ? <Badge tone="brand">Identified</Badge> : <Badge>Anonymous</Badge> : undefined}
      actions={
        p && isAdmin(workspace.role) ? (
          <Button variant="secondary" onClick={() => void remove()}>
            <Trash size={16} />
            Delete
          </Button>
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
      ) : !p ? (
        <Empty scene="bye" title="This visitor was deleted" />
      ) : (
        <div className={`${WIDE} space-y-6`}>
          <StatStrip cols={4}>
            <Stat icon={<MetricIcon id="mrr" />} label="MRR" value={p.customers.length ? fmtMoneyExact(fromMinor(p.customers.reduce((a, c) => a + c.mrr, 0), currency), currency) : "—"} />
            <Stat icon={<LinkIcon size={16} />} label="First source" value={<span className="flex items-center gap-2.5"><SourceIcon label={p.source} size={24} /><span className="min-w-0 wrap-anywhere">{p.source}</span></span>} sub={p.channel !== p.source ? p.channel : undefined} />
            <Stat icon={<Activity size={16} />} label="Visits" value={fmtNum(p.sessions)} />
            <Stat icon={<FileText size={16} />} label="Page views" value={fmtNum(p.pageviews)} />
          </StatStrip>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <Journey key={load.data.steps[0]?.id ?? ""} id={id} first={load.data.steps} />
            <Facts p={p} currency={currency} />
          </div>
        </div>
      )}
    </Page>
  );
}

function Journey({ id, first }: { id: string; first: Step[] }) {
  const { sb, workspace } = useShell();
  const [steps, setSteps] = useState(first);
  const [more, setMore] = useState(first.length >= JOURNEY_PAGE);
  const [busy, setBusy] = useState(false);
  async function older() {
    if (busy) return;
    setBusy(true);
    try {
      const page = await loadJourney(sb, workspace.id, id, steps.at(-1));
      const have = new Set(steps.map((s) => s.id));
      const added = page.filter((s) => !have.has(s.id));
      setSteps([...steps, ...added]);
      setMore(page.length >= JOURNEY_PAGE && added.length > 0);
    } catch {
      notify("Couldn't load older events.", { label: "Retry", run: () => void older() });
    }
    setBusy(false);
  }
  return (
    <section className="min-w-0 card" aria-labelledby="journey">
      <h2 id="journey" className="border-b border-line px-5 py-4 text-[16px] leading-6 font-semibold">
        Journey
      </h2>
      {!steps.length ? (
        <Empty compact scene="quiet" title="No recent events" />
      ) : (
        <ol className="px-5 py-5">
          {steps.map((s, i) => (
            <JourneyStep key={s.id} s={s} last={i === steps.length - 1 && !more} />
          ))}
        </ol>
      )}
      {more ? (
        <div className="flex justify-center border-t border-line p-3">
          <Button variant="secondary" small onClick={() => void older()} disabled={busy} aria-busy={busy}>
            {busy ? <Loader size={4} /> : <ChevronDown size={16} />}
            Load older
          </Button>
        </div>
      ) : null}
    </section>
  );
}

// Money coming in is a full blue tile, a problem takes its status color, something they did is ice, and a page is open.
const TILE: Record<Step["tone"], string> = { green: "border-brand bg-brand text-white", red: "border-danger-soft bg-danger-soft text-danger", amber: "border-warning-soft bg-warning-soft text-warning", brand: "border-brand-soft bg-brand-soft text-brand", gray: "border-line-strong bg-panel text-muted" };

function JourneyStep({ s, last }: { s: Step; last: boolean }) {
  const code = s.currency.toUpperCase();
  const stripe = s.text === "Stripe";
  return (
    <li className="relative flex items-start gap-4 pb-5 last:pb-0">
      {last ? null : <span aria-hidden="true" className="absolute top-7 bottom-0 left-[13.5px] w-px bg-line-strong" />}
      <span aria-hidden="true" className={`tile-round relative flex size-7 shrink-0 items-center justify-center border ${TILE[s.tone]}`}>
        {s.kind === "pageview" && s.text === "/" ? <House size={14} /> : <EventIcon kind={s.kind} />}
      </span>
      <span className="min-w-0 flex-1 pt-0.5">
        <span className="flex flex-wrap items-baseline gap-x-3">
          <span className="min-w-0 text-[15px] leading-6 font-medium wrap-anywhere text-ink">{stripe ? s.label : s.text}</span>
          {s.amount != null ? <span className="num text-[15px] leading-6 font-semibold text-ink">{fmtMoneyExact(fromMinor(s.amount, code), code)}</span> : null}
        </span>
        <span className="flex flex-wrap items-baseline gap-x-3 text-[14px] leading-5 text-muted">
          <span className="flex items-center gap-1.5 self-center">
            {stripe ? <StripeLogo size={14} /> : null}
            {stripe ? "Stripe" : s.label}
          </span>
          <span tabIndex={0} className="num rounded-xs">
            {fmtAgo(s.at)}
            <HoverTip text={fmtDateTime(s.at, { year: true })} placement="top" />
          </span>
        </span>
        {s.source ? (
          <span className="mt-0.5 flex items-center gap-1.5 text-[14px] leading-5 text-muted">
            <SourceIcon label={s.source} size={14} />
            <span className="min-w-0 wrap-anywhere">New visit from {s.source}</span>
          </span>
        ) : null}
        {s.props.map(([k, v]) => (
          <span key={k} className="block text-[14px] leading-5 wrap-anywhere text-muted">
            {k}: {v}
          </span>
        ))}
      </span>
    </li>
  );
}

function Facts({ p, currency }: { p: Profile; currency: string }) {
  const { demo } = useShell();
  const facts: [string, React.ReactNode, React.ReactNode][] = [
    ["Email", p.person?.email, <Mail key="i" size={16} />],
    ["User ID", p.person?.user_id !== p.person?.email ? p.person?.user_id : null, <KeyRound key="i" size={16} />],
    ...(p.person?.traits ?? []).map(([k, v]): [string, React.ReactNode, React.ReactNode] => [k, v, <Tag key="i" size={16} />]),
    ["Website", p.domain, <SiteIcon key="i" domain={p.domain} demo={demo} size={16} />],
    ["First seen", fmtDate(p.first_seen), <CalendarDays key="i" size={16} />],
    ["First page", p.landing, p.landing === "/" ? <House key="i" size={16} /> : <FileText key="i" size={16} />],
    ["Medium", p.medium, <Send key="i" size={16} />],
    ["Campaign", p.campaign, <Megaphone key="i" size={16} />],
    ["Latest source", p.last && p.last.source !== p.source ? p.last.source : null, p.last ? <SourceIcon key="i" label={p.last.source} size={16} /> : null],
    ["Last seen", p.last ? fmtAgo(p.last.seen) : null, <Clock key="i" size={16} />],
  ];
  return (
    <div className="min-w-0 space-y-6">
      {p.customers.length ? (
        <Panel title="Stripe customer" icon={<StripeLogo />}>
          {p.customers.map((c) => (
            <li key={c.customer_id} className="space-y-1 border-b border-line px-5 py-3 last:border-b-0">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="min-w-0 flex-1 text-[15px] leading-5 wrap-anywhere text-ink">{c.name ?? c.email ?? c.customer_id}</span>
                <span className="num text-[14px] text-ink">{fmtMoneyExact(fromMinor(c.mrr, currency), currency)}</span>
              </p>
              <p className="font-mono text-[13px] leading-[18px] wrap-anywhere text-muted">{c.customer_id}</p>
              <p className="flex flex-wrap gap-1.5">
                <Badge>{MATCH_LABEL[c.method]}</Badge>
                {!c.attributed ? <Badge tone="amber">Customer before first visit</Badge> : null}
              </p>
            </li>
          ))}
        </Panel>
      ) : null}
      <Panel title="Details">
        {facts
          .filter(([, v]) => v)
          .map(([k, v, icon]) => (
            <li key={k} className="grid grid-cols-[1rem_5.5rem_minmax(0,1fr)] gap-2.5 border-b border-line px-5 py-2.5 text-[14px] leading-5 last:border-b-0">
              <span className="flex h-5 items-center text-muted">{icon}</span>
              <span className="wrap-anywhere text-muted">{k}</span>
              <span className="wrap-anywhere text-ink">{v}</span>
            </li>
          ))}
      </Panel>
      <Panel title={p.browsers.length > 1 ? "Browsers" : "Browser"}>
        {p.browsers.map((b) => (
          <li key={b.id} className="border-b border-line px-5 py-3 text-[14px] leading-5 last:border-b-0">
            <span className="grid grid-cols-2 gap-x-3 gap-y-2 text-ink">
              {(["browser", "os", "device", "country"] as const).map((by) =>
                b[by] ? (
                  <span key={by} className="flex min-w-0 items-center gap-2">
                    <DimIcon by={by} value={b[by]} size={16} />
                    <span className="min-w-0 wrap-anywhere">{valueLabel(by, b[by])}</span>
                  </span>
                ) : null,
              )}
              {b.browser || b.os || b.device || b.country ? null : "Unknown"}
            </span>
            {p.browsers.length > 1 ? <span className="num mt-2 block text-muted">Last seen {fmtAgo(b.last_seen)}</span> : null}
          </li>
        ))}
      </Panel>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card">
      <h2 className="flex items-center gap-2.5 border-b border-line px-5 py-4 text-[16px] leading-6 font-semibold">
        {icon}
        {title}
      </h2>
      <ul>{children}</ul>
    </section>
  );
}
