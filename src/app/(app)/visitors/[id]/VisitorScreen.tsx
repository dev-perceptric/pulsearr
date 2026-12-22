"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { askConfirm } from "@/components/Dialogs";
import { HoverTip } from "@/components/Floating";
import { Trash } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { useSources } from "@/components/revenue";
import { rpcWrite } from "@/components/rpcWrite";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { announceChange, Badge, Button, ErrorNote, Loading, Page, Stat, StatStrip, useLoad, WIDE } from "@/components/ui";
import { MATCH_LABEL, visitorName, type Profile, type Step } from "@/components/visitorState";
import { JOURNEY_PAGE, loadJourney, loadProfile } from "@/components/visitors";
import { fmtAgo, fmtDate, fmtDateTime, fmtMoneyExact, fmtNum, fromMinor } from "@/lib/format";

// One visitor (docs/m7-visitors.md): who they are, where they first came from, their Stripe customer and how it was
// matched, and everything they did, newest first, with Stripe's events in between.

export function VisitorScreen({ id }: { id: string }) {
  const { sb, workspace } = useShell();
  const router = useRouter();
  const currency = (useSources(sb, workspace.id).data?.currency ?? "usd").toUpperCase();
  const load = useLoad(async () => ({ profile: await loadProfile(sb, workspace.id, id), steps: await loadJourney(sb, workspace.id, id) }), `${workspace.id}:${id}`, `visitor:${workspace.id}:${id}`);
  const p = load.data?.profile ?? null;
  const name = p ? visitorName({ id: p.id, ...(p.person ?? { name: p.customers[0]?.name, email: p.customers[0]?.email }) }) : "Visitor";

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
      title={name}
      crumbs={[{ label: "Visitors", onClick: () => router.push("/visitors") }]}
      badge={p ? p.customers.length ? <Badge tone="green">Customer</Badge> : p.person ? <Badge tone="brand">Identified</Badge> : <Badge>Anonymous</Badge> : undefined}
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
              Retry
            </Button>
          </div>
        ) : (
          <Loading />
        )
      ) : !p ? (
        <p className={`${WIDE} py-12 text-center text-[14px] text-muted`}>This visitor was deleted</p>
      ) : (
        <div className={`${WIDE} space-y-6`}>
          <StatStrip cols={4}>
            <Stat label="MRR" value={p.customers.length ? fmtMoneyExact(fromMinor(p.customers.reduce((a, c) => a + c.mrr, 0), currency), currency) : "—"} />
            <Stat label="First source" value={p.source} sub={p.channel !== p.source ? p.channel : undefined} />
            <Stat label="Visits" value={fmtNum(p.sessions)} />
            <Stat label="Page views" value={fmtNum(p.pageviews)} />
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
    <section className="min-w-0 border border-line bg-panel" aria-labelledby="journey">
      <h2 id="journey" className="border-b border-line px-6 py-4 text-[16px] leading-[22px] font-semibold">
        Journey
      </h2>
      {!steps.length ? (
        <p className="px-6 py-8 text-[14px] text-muted">No recent events</p>
      ) : (
        <ol>
          {steps.map((s) => {
            const code = s.currency.toUpperCase();
            return (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 border-b border-line px-4 py-3 last:border-b-0 md:grid-cols-[7rem_minmax(0,1fr)_auto_7rem] md:px-6">
                <span className="pt-px max-md:col-start-1 max-md:row-start-1">
                  <Badge tone={s.tone}>{s.label}</Badge>
                </span>
                <span className="min-w-0 max-md:col-start-1 max-md:row-start-2">
                  <span className="block text-[14px] leading-5 wrap-anywhere text-ink">{s.text}</span>
                  {s.source ? <span className="block text-[12px] leading-4 wrap-anywhere text-muted">New visit from {s.source}</span> : null}
                  {s.props.map(([k, v]) => (
                    <span key={k} className="block text-[12px] leading-4 wrap-anywhere text-muted">
                      {k}: {v}
                    </span>
                  ))}
                </span>
                <span className="num text-right text-[14px] leading-5 text-ink max-md:col-start-2 max-md:row-start-2">{s.amount != null ? fmtMoneyExact(fromMinor(s.amount, code), code) : null}</span>
                <span tabIndex={0} className="num rounded-xs text-right text-[13px] leading-5 text-muted max-md:col-start-2 max-md:row-start-1">
                  {fmtAgo(s.at)}
                  <HoverTip text={fmtDateTime(s.at, { year: true })} placement="top-end" />
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {more ? (
        <div className="flex justify-center border-t border-line p-3">
          <Button variant="secondary" small onClick={() => void older()} disabled={busy} aria-busy={busy}>
            {busy ? <Loader size={4} /> : null}
            Load older
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function Facts({ p, currency }: { p: Profile; currency: string }) {
  const facts: [string, React.ReactNode][] = [
    ["Email", p.person?.email],
    ["User ID", p.person?.user_id !== p.person?.email ? p.person?.user_id : null],
    ...(p.person?.traits ?? []),
    ["Website", p.domain],
    ["First seen", fmtDate(p.first_seen)],
    ["First page", p.landing],
    ["Medium", p.medium],
    ["Campaign", p.campaign],
    ["Latest source", p.last && p.last.source !== p.source ? p.last.source : null],
    ["Last seen", p.last ? fmtAgo(p.last.seen) : null],
  ];
  return (
    <div className="min-w-0 space-y-6">
      {p.customers.length ? (
        <Panel title="Stripe customer">
          {p.customers.map((c) => (
            <li key={c.customer_id} className="space-y-1 border-b border-line px-6 py-3 last:border-b-0">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="min-w-0 flex-1 text-[14px] leading-5 wrap-anywhere text-ink">{c.name ?? c.email ?? c.customer_id}</span>
                <span className="num text-[13px] text-ink">{fmtMoneyExact(fromMinor(c.mrr, currency), currency)}</span>
              </p>
              <p className="font-mono text-[12px] leading-4 wrap-anywhere text-muted">{c.customer_id}</p>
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
          .map(([k, v]) => (
            <li key={k} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 border-b border-line px-6 py-2.5 text-[13px] leading-[18px] last:border-b-0">
              <span className="wrap-anywhere text-muted">{k}</span>
              <span className="wrap-anywhere text-ink">{v}</span>
            </li>
          ))}
      </Panel>
      <Panel title={p.browsers.length > 1 ? "Browsers" : "Browser"}>
        {p.browsers.map((b) => (
          <li key={b.id} className="flex flex-wrap items-baseline gap-x-3 border-b border-line px-6 py-2.5 text-[13px] leading-[18px] last:border-b-0">
            <span className="min-w-0 flex-1 text-ink">{[b.browser, b.os, b.device].filter(Boolean).join(", ") || "Unknown"}</span>
            <span className="num text-muted">{fmtAgo(b.last_seen)}</span>
          </li>
        ))}
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border border-line bg-panel">
      <h2 className="border-b border-line px-6 py-4 text-[16px] leading-[22px] font-semibold">{title}</h2>
      <ul>{children}</ul>
    </section>
  );
}
