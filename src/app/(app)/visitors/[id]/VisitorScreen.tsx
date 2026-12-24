"use client";

import { Link, useRouter } from "@/components/AppLink";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { valueLabel } from "@/components/breakdownState";
import { askConfirm } from "@/components/Dialogs";
import { HoverTip } from "@/components/Floating";
import { Refresh, Trash } from "@/components/Icons";
import { DimIcon, EventIcon, SourceIcon, StripeLogo } from "@/components/Marks";
import { wholeMoney } from "@/components/overviewState";
import { useSources } from "@/components/revenue";
import { rpcWrite } from "@/components/rpcWrite";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { announceChange, Avatar, Badge, Button, CardHead, Email, Empty, ErrorNote, Loading, Page, Strip, StripNumber, useLoad, WIDE } from "@/components/ui";
import { Critter } from "@/components/Critter";
import { aliasOf } from "@/components/critters";
import { customerTag, isAnonymous, MATCH_LABEL, visitorName, type Profile, type Step } from "@/components/visitorState";
import { JOURNEY_PAGE, loadJourney, loadProfile } from "@/components/visitors";
import { usePlan } from "@/components/usePlan";
import { hasCompanies } from "@/lib/planStatus";
import { byDay } from "@/lib/days";
import { fmtAgo, fmtDate, fmtDateTime, fmtTime, fmtMoneyExact, fmtNum, fromMinor } from "@/lib/format";

// One visitor (docs/m7-visitors.md): who they are, where they first came from, their Stripe customer and how it was
// matched, and everything they did newest first, with Stripe's events in between.

export function VisitorScreen({ id }: { id: string }) {
  const { sb, workspace } = useShell();
  const router = useRouter();
  const currency = (useSources(sb, workspace.id).data?.currency ?? "usd").toUpperCase();
  const load = useLoad(async () => ({ profile: await loadProfile(sb, workspace.id, id), steps: await loadJourney(sb, workspace.id, id) }), `${workspace.id}:${id}`, `visitor:${workspace.id}:${id}`);
  const p = load.data?.profile ?? null;
  const who = p ? { id: p.id, ...(p.person ?? { name: p.customers[0]?.name, email: p.customers[0]?.email }) } : null;
  const name = who ? visitorName(who) : "Visitor";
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
      icon={who ? isAnonymous(who) ? <Critter who={aliasOf(who.id)} /> : <Avatar label={name} size={32} /> : undefined}
      title={name}
      crumbs={[{ label: "Visitors", onClick: () => router.push("/visitors") }]}
      badge={p ? tag ? <Badge tone={tag.tone}>{tag.label}</Badge> : p.person ? <Badge>Identified</Badge> : <Badge>Anonymous</Badge> : undefined}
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
        <div className={`${WIDE} card`}>
          <Strip label="Key numbers">
            <StripNumber label="MRR" value={p.customers.length ? wholeMoney(p.customers.reduce((a, c) => a + c.mrr, 0), currency) : "—"} />
            <StripNumber label="Visits" value={fmtNum(p.sessions)} />
            <StripNumber label="Page views" value={fmtNum(p.pageviews)} />
            <StripNumber label="First seen" value={fmtDate(p.first_seen, { year: false })} />
          </Strip>
          <div className="grid lg:grid-cols-[minmax(0,1fr)_360px]">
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
    <section className="min-w-0" aria-labelledby="journey">
      <CardHead id="journey" title="Journey" />
      {!steps.length ? (
        <Empty compact scene="quiet" title="No recent events" />
      ) : (
        <div className="space-y-6 px-4 py-5 md:px-5">
          {byDay(steps).map((d) => (
            <section key={d.title} aria-label={d.title}>
              <h3 className="mb-3 text-small text-muted">{d.title}</h3>
              <ol>
                {d.items.map((s, i) => (
                  <JourneyStep key={s.id} s={s} last={i === d.items.length - 1} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
      {more ? (
        <div className="flex justify-center border-t border-line p-3">
          <Button variant="secondary" onClick={() => void older()} busy={busy}>
            Load older
          </Button>
        </div>
      ) : null}
    </section>
  );
}

// Someone starting to pay is the one blue tile. A problem takes its status color, and everything else is open.
const TILE: Record<Step["tone"], string> = { red: "border-danger-soft bg-danger-soft text-danger", amber: "border-warning-soft bg-warning-soft text-warning", brand: "border-brand bg-brand text-white", gray: "border-line-strong bg-panel text-muted" };

function JourneyStep({ s, last }: { s: Step; last: boolean }) {
  const code = s.currency.toUpperCase();
  const stripe = s.text === "Stripe";
  return (
    <li className="relative flex items-start gap-3 pb-4 last:pb-0">
      {last ? null : <span aria-hidden="true" className="absolute top-8 bottom-0 left-[15.5px] w-px bg-line-strong" />}
      <span aria-hidden="true" className={`tile-round relative flex size-8 shrink-0 items-center justify-center border ${TILE[s.tone]}`}>
        <EventIcon kind={s.kind} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-3">
          <span className="min-w-0 font-medium wrap-anywhere text-ink">{stripe ? s.label : s.text}</span>
          {s.amount != null ? <span className="num font-semibold text-ink">{fmtMoneyExact(fromMinor(s.amount, code), code)}</span> : null}
        </span>
        <span className="flex flex-wrap gap-x-3 text-small text-muted">
          <span>{stripe ? "Stripe" : s.label}</span>
          {s.source ? <span className="wrap-anywhere">New visit from {s.source}</span> : null}
          <span tabIndex={0} className="num rounded-xs">
            {fmtTime(s.at)}
            <HoverTip text={fmtDateTime(s.at, { year: true })} placement="top" />
          </span>
        </span>
        {s.props.map(([k, v]) => (
          <span key={k} className="block text-small wrap-anywhere text-muted">
            {k}: {v}
          </span>
        ))}
      </span>
    </li>
  );
}

/** "company_size" as people read it: "Company size". */
const traitLabel = (k: string) => {
  const words = k.replace(/[_-]+/g, " ").trim() || k;
  return words[0]!.toUpperCase() + words.slice(1);
};

function Facts({ p, currency }: { p: Profile; currency: string }) {
  const companies = hasCompanies(usePlan().status);
  const facts: [string, React.ReactNode][] = [
    [
      "Company",
      companies && p.company ? (
        <Link key="c" href={`/companies/${p.company.id}`} className="rounded-xs font-medium text-brand hover:underline">
          {p.company.name}
        </Link>
      ) : null,
    ],
    ["First source", <Source key="s" label={p.source} />],
    ["Channel", p.channel !== p.source ? p.channel : null],
    ["Medium", p.medium],
    ["Campaign", p.campaign],
    ["First page", p.landing],
    ["Latest source", p.last && p.last.source !== p.source ? <Source key="s" label={p.last.source} /> : null],
    ["Last seen", p.last ? fmtAgo(p.last.seen) : null],
    ["Website", p.domain],
    ["Email", p.person?.email ? <Email key="e">{p.person.email}</Email> : null],
    ["User ID", p.person?.user_id !== p.person?.email ? p.person?.user_id : null],
  ];
  // What the website sent along, unless a line above says it already.
  const said = new Set(facts.filter(([, v]) => v).map(([k]) => k));
  for (const [k, v] of p.person?.traits ?? []) if (!said.has(traitLabel(k))) facts.push([traitLabel(k), v]);
  return (
    <div className="min-w-0 border-line max-lg:border-t lg:border-l">
      <CardHead title="Details" />
      <dl className="space-y-3 px-4 py-4 md:px-5">
        {facts
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <Fact key={k} name={k}>
              {v}
            </Fact>
          ))}
      </dl>
      {p.customers.length ? (
        <div className="border-t border-line">
          <CardHead title="Stripe customer">
            <StripeLogo />
          </CardHead>
          <ul className="space-y-4 px-4 py-4 md:px-5">
            {p.customers.map((c) => (
              <li key={c.customer_id} className="space-y-1">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="min-w-0 flex-1 font-medium wrap-anywhere">{c.name ?? c.email ?? c.customer_id}</span>
                  <span className="num font-semibold">{wholeMoney(c.mrr, currency)}</span>
                </p>
                <p className="font-mono text-small wrap-anywhere text-muted">{c.customer_id}</p>
                <p className="text-small text-muted">{MATCH_LABEL[c.method]}</p>
                {!c.attributed ? <Badge tone="amber">Customer before first visit</Badge> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="border-t border-line">
        <CardHead title={p.browsers.length > 1 ? "Browsers" : "Browser"} />
        <ul className="space-y-4 px-4 py-4 md:px-5">
          {p.browsers.map((b) => (
            <li key={b.id} className="space-y-2">
              <span className="grid grid-cols-2 gap-x-3 gap-y-2">
                {(["browser", "os", "country", "device", "language"] as const).map((by) =>
                  b[by] ? (
                    <span key={by} className="flex min-w-0 items-center gap-2">
                      <DimIcon by={by} value={b[by]} size={16} />
                      <span className="min-w-0 wrap-anywhere">{valueLabel(by, b[by])}</span>
                    </span>
                  ) : null,
                )}
                {b.browser || b.os || b.device || b.country ? null : "Unknown"}
              </span>
              {p.browsers.length > 1 ? <span className="num block text-small text-muted">Last seen {fmtAgo(b.last_seen)}</span> : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const Source = ({ label }: { label: string }) => (
  <span className="flex items-center gap-2">
    <SourceIcon label={label} size={16} />
    <span className="min-w-0 wrap-anywhere">{label}</span>
  </span>
);

const Fact = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
    <dt className="wrap-anywhere text-muted">{name}</dt>
    <dd className="wrap-anywhere text-ink">{children}</dd>
  </div>
);
