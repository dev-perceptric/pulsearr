"use client";

import { useRouter } from "@/components/AppLink";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { askConfirm } from "@/components/Dialogs";
import { HoverTip } from "@/components/Floating";
import { FileText, Flag, LogIn, Star, Trash, UserIcon, Warning, X } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { Otto } from "@/components/Otto";
import { useSources } from "@/components/revenue";
import { rpcWrite } from "@/components/rpcWrite";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { announceChange, Badge, Button, ErrorNote, Loading, Page, Stat, StatStrip, useLoad, WIDE } from "@/components/ui";
import { customerTag, MATCH_LABEL, visitorName, type Profile, type Step } from "@/components/visitorState";
import { JOURNEY_PAGE, loadJourney, loadProfile } from "@/components/visitors";
import { countryName, fmtAgo, fmtDate, fmtDateTime, fmtMoneyExact, fmtNum, fromMinor } from "@/lib/format";

// One visitor (docs/m7-visitors.md): who they are, where they first came from, their Stripe customer and how it was
// matched, and everything they did as a winding path, newest first, with Stripe's
// events in between.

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
              Retry
            </Button>
          </div>
        ) : (
          <Loading />
        )
      ) : !p ? (
        <p className={`${WIDE} py-12 text-center text-[15px] text-muted`}>This visitor was deleted</p>
      ) : (
        <div className={`${WIDE} space-y-6`}>
          <StatStrip cols={4}>
            <Stat label="MRR" value={p.customers.length ? fmtMoneyExact(fromMinor(p.customers.reduce((a, c) => a + c.mrr, 0), currency), currency) : "—"} />
            <Stat label="First source" value={p.source} sub={p.channel !== p.source ? p.channel : undefined} />
            <Stat label="Visits" value={fmtNum(p.sessions)} />
            <Stat label="Page views" value={fmtNum(p.pageviews)} />
          </StatStrip>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <Journey key={load.data.steps[0]?.id ?? ""} id={id} first={load.data.steps} happy={p.customers.some((c) => c.mrr > 0)} />
            <Facts p={p} currency={currency} />
          </div>
        </div>
      )}
    </Page>
  );
}

function Journey({ id, first, happy }: { id: string; first: Step[]; happy: boolean }) {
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
      <h2 id="journey" className="border-b border-line px-5 py-4 text-[16px] leading-6 font-black">
        Journey
      </h2>
      {!steps.length ? (
        <p className="px-5 py-8 text-[15px] text-muted">No recent events</p>
      ) : (
        <ol className={`path relative px-4 pt-6 pb-4 md:px-8 ${happy ? "xl:pr-44" : ""}`}>
          {happy ? (
            <li aria-hidden="true" className="absolute top-8 right-8 hidden xl:block">
              <Otto mood="cheer" size={132} />
            </li>
          ) : null}
          {steps.map((s, i) => (
            <JourneyStep key={s.id} s={s} at={i} last={i === steps.length - 1 && !more} />
          ))}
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

// The path sways: each step sits this many pixels from the left, over and over, times --sway (.path in globals.css).
const SWAY = [0, 26, 40, 26];
const REACH = 40;
const NODE = 52;

/** The token for a step: a new visit, a page, a goal, who they are, or what Stripe says happened. */
function nodeOf(s: Step): { look: string; edge: string; icon: React.ReactNode } {
  if (s.tone === "green") return { look: "bg-sun text-sun-ink", edge: "var(--sun-deep)", icon: <Star size={24} className="fill-current" /> };
  if (s.tone === "red") return { look: "bg-danger text-white", edge: "var(--down-deep)", icon: <X size={24} /> };
  if (s.tone === "amber") return { look: "bg-bronze text-ink", edge: "var(--bronze-deep)", icon: <Warning size={24} /> };
  if (s.source) return { look: "bg-mint text-white", edge: "var(--mint-deep)", icon: <LogIn size={24} /> };
  if (s.label === "Identified") return { look: "bg-brand text-white", edge: "var(--pulse-blue-deep)", icon: <UserIcon size={24} /> };
  if (s.tone === "brand") return { look: "bg-brand text-white", edge: "var(--pulse-blue-deep)", icon: <Flag size={24} /> };
  return { look: "bg-brand-soft text-brand", edge: "var(--sky)", icon: <FileText size={22} /> };
}

function JourneyStep({ s, at, last }: { s: Step; at: number; last: boolean }) {
  const code = s.currency.toUpperCase();
  const node = nodeOf(s);
  const x = SWAY[at % SWAY.length]!;
  const next = SWAY[(at + 1) % SWAY.length]!;
  const stripe = s.text === "Stripe";
  return (
    <li className="relative flex min-h-[84px] items-start gap-4 pb-5">
      {last ? null : (
        <svg aria-hidden="true" className="absolute h-full" style={{ top: NODE / 2, left: NODE / 2, width: `calc(${REACH}px * var(--sway))` }} viewBox={`0 0 ${REACH} 100`} overflow="visible" preserveAspectRatio="none">
          <line x1={x} y1="0" x2={next} y2="100" className="stroke-line" strokeWidth="9" strokeLinecap="round" strokeDasharray="0.1 17" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <span className={`token relative ${node.look}`} style={{ width: NODE, height: NODE - 4, marginLeft: `calc(${x}px * var(--sway))`, "--edge": node.edge } as React.CSSProperties}>
        {node.icon}
      </span>
      <span className="min-w-0 flex-1 pt-0.5">
        <span className="flex flex-wrap items-baseline gap-x-3">
          <span className="min-w-0 text-[16px] leading-6 font-semibold wrap-anywhere text-ink">{stripe ? s.label : s.text}</span>
          {s.amount != null ? <span className="num text-[16px] leading-6 font-black text-ink">{fmtMoneyExact(fromMinor(s.amount, code), code)}</span> : null}
        </span>
        <span className="flex flex-wrap items-baseline gap-x-3 text-[14px] leading-5 text-muted">
          <span>{stripe ? "Stripe" : s.label}</span>
          <span tabIndex={0} className="num rounded-xs">
            {fmtAgo(s.at)}
            <HoverTip text={fmtDateTime(s.at, { year: true })} placement="top" />
          </span>
        </span>
        {s.source ? <span className="block text-[14px] leading-5 wrap-anywhere text-muted">New visit from {s.source}</span> : null}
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
          .map(([k, v]) => (
            <li key={k} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 border-b border-line px-5 py-2.5 text-[14px] leading-5 last:border-b-0">
              <span className="wrap-anywhere text-muted">{k}</span>
              <span className="wrap-anywhere text-ink">{v}</span>
            </li>
          ))}
      </Panel>
      <Panel title={p.browsers.length > 1 ? "Browsers" : "Browser"}>
        {p.browsers.map((b) => (
          <li key={b.id} className="flex flex-wrap items-baseline gap-x-3 border-b border-line px-5 py-2.5 text-[14px] leading-5 last:border-b-0">
            <span className="min-w-0 flex-1 text-ink">{[b.browser, b.os, b.device, b.country && countryName(b.country)].filter(Boolean).join(", ") || "Unknown"}</span>
            <span className="num text-muted">{fmtAgo(b.last_seen)}</span>
          </li>
        ))}
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card">
      <h2 className="border-b border-line px-5 py-4 text-[16px] leading-6 font-black">{title}</h2>
      <ul>{children}</ul>
    </section>
  );
}
