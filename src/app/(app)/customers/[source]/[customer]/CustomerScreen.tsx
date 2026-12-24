"use client";

import { useState } from "react";
import { Link, useRouter } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { MetricChart } from "@/components/Chart";
import { eventLabel, eventTone, mrrPoints, STATUS_LABEL, statusTone, subscriptionLine, subscriptionTag, type CustomerEvent, type Profile } from "@/components/customerState";
import { EventIcon, SourceIcon, StripeLogo } from "@/components/Marks";
import { rangeText } from "@/components/RangePicker";
import { loadCustomer, useSources } from "@/components/revenue";
import { lastSynced } from "@/components/sourceState";
import { LoadError } from "@/components/StripeGate";
import { Avatar, Badge, Button, CardHead, CopyButton, Email, Empty, Loading, Page, Strip, StripNumber, useLoad, WIDE } from "@/components/ui";
import { localDay } from "@/lib/chart";
import { fmtAgo, fmtDate, fmtDateTime, fmtMoney, fmtMoneyExact, fmtMoneyTick, fmtNum, fromMinor } from "@/lib/format";
import { defaultInterval, today } from "@/lib/ranges";

// One customer (docs/m2-plan.md section 1): what they pay now and have paid so far, their MRR since the first day,
// everything that happened, newest first, their subscriptions, and what first brought them to the website.

const PAGE = 50;

export function CustomerScreen({ source, id }: { source: string; id: string }) {
  const { sb, workspace } = useShell();
  const router = useRouter();
  const src = useSources(sb, workspace.id);
  // Wrapped, so "not a customer here" (null inside) reads apart from "still loading".
  const load = useLoad(async () => ({ profile: await loadCustomer(sb, workspace.id, source, id) }), `${workspace.id}:${source}:${id}`, `customer:${workspace.id}:${source}:${id}`);
  const p = load.data?.profile ?? null;
  const name = p ? (p.name ?? p.email ?? p.customer_id) : "Customer";
  return (
    <Page
      icon={p ? <Avatar label={name} size={32} /> : undefined}
      title={name}
      crumbs={[{ label: "Customers", onClick: () => router.push("/customers") }]}
      badge={p ? <Badge tone={statusTone(p.status)}>{STATUS_LABEL[p.status]}</Badge> : undefined}
    >
      {!load.data || !src.data ? (
        load.error || src.error ? (
          <LoadError
            message={load.error || src.error}
            onRetry={() => {
              load.reload();
              src.reload();
            }}
          />
        ) : (
          <Loading />
        )
      ) : !p ? (
        <Empty scene="search" title={`This customer isn't in ${workspace.name}`} />
      ) : (
        <Record p={p} currency={src.data.currency.toUpperCase()} synced={lastSynced(src.data.sources)} />
      )}
    </Page>
  );
}

function Record({ p, currency, synced }: { p: Profile; currency: string; synced: string | null }) {
  const now = today();
  const since = p.days[0]?.from ?? null;
  const interval = since ? defaultInterval({ from: since, to: now }) : "day";
  const points = mrrPoints(p.days, now, interval, currency);
  const fmt = (v: number | null) => fmtMoney(v, currency);
  const mixed = p.paid.some((x) => x.currency.toUpperCase() !== currency);
  const paid = p.paid.map((x) => fmtMoney(fromMinor(x.amount, x.currency), x.currency.toUpperCase(), { code: mixed }));
  return (
    <div className={`${WIDE} card`}>
      <Strip label="Key numbers">
        <StripNumber label="MRR" value={fmt(fromMinor(p.mrr, currency))} />
        <StripNumber
          label="Total paid"
          value={
            paid.length > 1
              ? paid.map((x) => (
                  <span key={x} className="block">
                    {x}
                  </span>
                ))
              : (paid[0] ?? fmt(0))
          }
        />
        <StripNumber label="Payments" value={fmtNum(p.events.filter((e) => e.kind === "payment").length)} />
        <StripNumber label="Customer since" value={p.since ? fmtDate(localDay(p.since)) : "—"} />
      </Strip>
      {since ? (
        <section className="border-b border-line" aria-labelledby="customer-mrr">
          <CardHead id="customer-mrr" title="MRR">
            <p className="num text-muted">{rangeText({ from: since, to: now })}</p>
          </CardHead>
          <div className="px-4 py-5 md:px-5">
            <MetricChart periods={points.map((x) => x.period)} values={points.map((x) => x.value)} bars={false} interval={interval} format={fmt} tick={(v) => fmtMoneyTick(v, currency)} height={220} label={`MRR by ${interval}, ${rangeText({ from: since, to: now })}: now ${fmt(fromMinor(p.mrr, currency))}.`} />
          </div>
        </section>
      ) : null}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px]">
        <Activity events={p.events} />
        <div className="min-w-0 border-line max-lg:border-t lg:border-l">
          <Subscriptions p={p} />
          <div className="border-t border-line">
            <CardHead title="Details" />
            <dl className="space-y-3 px-4 py-4 md:px-5">
              {p.source ? (
                <Detail label="First source">
                  <span className="flex items-center gap-2">
                    <SourceIcon label={p.source} size={16} />
                    <span className="min-w-0 wrap-anywhere">{p.source}</span>
                  </span>
                </Detail>
              ) : null}
              {p.visitor ? (
                <Detail label="Website">
                  <Link href={`/visitors/${p.visitor}`} className="tap rounded-xs font-medium text-brand hover:underline">
                    See their journey
                  </Link>
                </Detail>
              ) : null}
              {p.email ? (
                <Detail label="Email" copy={p.email}>
                  <Email>{p.email}</Email>
                </Detail>
              ) : null}
              <Detail label="Customer ID" copy={p.customer_id}>
                {p.customer_id}
              </Detail>
            </dl>
          </div>
        </div>
      </div>
      <p className="flex min-h-12 items-center gap-2 border-t border-line px-4 py-2 text-small text-muted md:px-5">
        <StripeLogo size={16} />
        From Stripe{synced ? `, updated ${fmtAgo(synced)}` : ""}
      </p>
    </div>
  );
}

const Detail = ({ label, copy, children }: { label: string; copy?: string; children: React.ReactNode }) => (
  <div className="flex min-h-9 items-center gap-3">
    <dt className="w-24 shrink-0 text-muted">{label}</dt>
    <dd className="min-w-0 flex-1 wrap-anywhere text-ink">{children}</dd>
    {copy ? <CopyButton text={copy} label={`Copy ${label === "Email" ? "email" : "customer ID"}`} /> : null}
  </div>
);

function Subscriptions({ p }: { p: Profile }) {
  return (
    <section aria-labelledby="subscriptions">
      <CardHead id="subscriptions" title="Subscriptions" />
      {p.subscriptions.length ? (
        <ul>
          {p.subscriptions.map((s) => {
            const tag = subscriptionTag(s);
            return (
              <li key={s.id} className="flex min-h-12 items-center gap-3 border-b border-line px-4 py-2 last:border-b-0 md:px-5">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium wrap-anywhere text-ink">{s.plans.map((x) => (x.quantity === 1 ? x.name : `${x.name} × ${fmtNum(x.quantity)}`)).join(", ") || s.id}</span>
                  <span className="num block text-small text-muted">{subscriptionLine(s)}</span>
                </span>
                <Badge tone={tag.tone}>{tag.label}</Badge>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-4 py-4 text-muted md:px-5">No subscriptions</p>
      )}
    </section>
  );
}

const EVENT_COLOR = { gray: "text-muted", red: "text-danger", amber: "text-warning" } as const;

function Activity({ events }: { events: CustomerEvent[] }) {
  const [shown, setShown] = useState(PAGE);
  const money = (n: number, cur: string, code = false) => fmtMoneyExact(fromMinor(n, cur), cur.toUpperCase(), { code });
  return (
    <section className="min-w-0" aria-labelledby="activity">
      <CardHead id="activity" title="Activity" />
      {events.length ? (
        <ul>
          {events.slice(0, shown).map((e) => {
            const other = e.original_currency.toLowerCase() !== e.currency.toLowerCase();
            return (
              <li key={`${e.kind}:${e.id}`} className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-line px-4 py-2 last:border-b-0 md:grid-cols-[10rem_minmax(0,1fr)_auto] md:px-5">
                <span className={`flex items-center gap-2 ${EVENT_COLOR[eventTone(e.kind)]}`}>
                  <EventIcon kind={e.kind} />
                  {eventLabel(e.kind)}
                </span>
                <span className="num text-muted max-md:row-start-2 max-md:text-small">{fmtDateTime(e.at, { weekday: false, year: true })}</span>
                <span className="num text-right font-semibold text-ink">
                  {money(e.amount, e.currency, other)}
                  {other ? <span className="block text-small font-normal text-muted">{money(e.original_amount, e.original_currency, true)}</span> : null}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty compact scene="quiet" title="Nothing has happened yet" />
      )}
      {events.length > shown ? (
        <div className="flex justify-center border-t border-line p-3">
          <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>
            Show more
          </Button>
        </div>
      ) : null}
    </section>
  );
}
