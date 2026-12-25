"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { Refresh } from "@/components/Icons";
import { DimIcon, PICTURED } from "@/components/Marks";
import { wholeMoney } from "@/components/overviewState";
import { RangePicker } from "@/components/RangePicker";
import { setQuery, useRange, useSources } from "@/components/revenue";
import { useSiteIntro } from "@/components/SiteIntro";
import { useSitePick } from "@/components/SitePicker";
import { Button, Empty, ErrorNote, Loading, Page, Segmented, TABLE, Td, Th, useHeld, useLoad, WIDE } from "@/components/ui";
import { BYS, channelTotal, valueOf, type By } from "@/components/visitorState";
import { loadChannels, useSites } from "@/components/visitors";
import { fmtNum, fmtPercent } from "@/lib/format";
import type { Range } from "@/lib/ranges";
import { WhoStays } from "./WhoStays";

// Revenue by where customers first came from (docs/m7-visitors.md). Every customer is in exactly one row, "Unknown"
// when no visit before they became a customer was seen, so the MRR columns add up to Revenue's. With one website picked, only
// customers first seen on it count. "Who stays" (WhoStays.tsx) follows the same customers from the day they started.

type View = "revenue" | "stays";
const VIEWS: { value: View; label: string }[] = [
  { value: "revenue", label: "Revenue" },
  { value: "stays", label: "Who stays" },
];

export function ChannelsScreen() {
  const { sb, workspace } = useShell();
  const sites = useSites(sb, workspace.id);
  const intro = useSiteIntro(sites, "channels", "See which channels bring revenue");
  const [site, picker] = useSitePick(sites);
  const currency = (useSources(sb, workspace.id).data?.currency ?? "usd").toUpperCase();
  const [range, setRange, now] = useRange();
  const query = useSearchParams();
  const [by, setBy] = useState<By>(() => BYS.find((b) => b.value === query.get("by"))?.value ?? "channel");
  const [view, setView] = useState<View>(() => (query.get("view") === "stays" ? "stays" : "revenue"));
  return (
    <Page
      title="Channels"
      actions={
        intro ? undefined : (
          <>
            {picker}
            {view === "stays" ? null : <RangePicker range={range} now={now} onChange={setRange} />}
          </>
        )
      }
      toolbar={
        intro ? undefined : (
          <>
            <Segmented
              label="Show"
              value={view}
              options={VIEWS}
              onChange={(v) => {
                setView(v);
                setQuery("view", v === "stays" ? v : null);
              }}
            />
            <Segmented
              label="Group by"
              value={by}
              options={BYS}
              onChange={(v) => {
                setBy(v);
                setQuery("by", v);
              }}
            />
          </>
        )
      }
    >
      {intro ??
        (view === "stays" ? <WhoStays by={by} site={site} currency={currency} /> : <Revenue by={by} range={range} site={site} currency={currency} />)}
    </Page>
  );
}

/** What each channel brought in the range, and the MRR it has at the end of it. */
function Revenue({ by, range, site, currency }: { by: By; range: Range; site: string | null; currency: string }) {
  const { sb, workspace } = useShell();
  const key = `${by}:${range.from}:${range.to}:${site ?? ""}`;
  const load = useLoad(() => loadChannels(sb, workspace.id, by, range, site), `${workspace.id}:${key}`, `channels:${workspace.id}:${key}`);
  const [held, stale] = useHeld(load.data, `${workspace.id}:${by}`);
  const rows = stale && load.error ? null : held;
  const total = channelTotal(rows ?? []);
  const money = (n: number) => wholeMoney(n, currency);
  const pictured = PICTURED.includes(by);
  return !rows ? (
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
  ) : !rows.length ? (
    <Empty scene="quiet" title="No visitors or customers in this range" />
  ) : (
    <div className={`${WIDE} ${stale ? "stale" : ""}`} aria-busy={stale}>
    <ul className="card xl:hidden" aria-label={BYS.find((b) => b.value === by)!.label}>
      {[...rows.map((r) => ({ ...r, key: `${r.known}:${r.label}` })), { ...total, label: "Total", known: true, key: "total" }].map((r) => (
        <li key={r.key} className="space-y-1 border-b border-line px-4 py-3 md:px-5 last:border-b-0">
          <p className="flex flex-wrap items-center gap-x-3 text-body font-medium text-ink">
            {pictured && r.key !== "total" ? <DimIcon by={by} value={valueOf(r)} known={r.known} /> : null}
            <span className={`min-w-0 flex-1 wrap-anywhere ${r.key === "total" ? "font-medium" : ""}`}>{r.label}</span>
            <span className="num">{money(r.mrr)}</span>
          </p>
          <p className="num text-small text-muted">
            {[r.known && r.visitors != null ? `${fmtNum(r.visitors)} ${r.visitors === 1 ? "visitor" : "visitors"}` : "", `${fmtNum(r.customers)} new ${r.customers === 1 ? "customer" : "customers"}`, `${money(r.new_mrr)} new MRR`, r.churned_mrr ? `${money(r.churned_mrr)} churned` : ""].filter(Boolean).join(", ")}
          </p>
          {r.key !== "total" && r.mrr > 0 ? <Share part={total.mrr ? r.mrr / total.mrr : null} /> : null}
        </li>
      ))}
    </ul>
    <div className="card hidden xl:block">
      <table className={TABLE}>
        <thead>
          <tr>
            <Th>{BYS.find((b) => b.value === by)!.label}</Th>
            <Th className="w-24 text-right">Visitors</Th>
            <Th className="w-24 text-right">Identified</Th>
            <Th className="w-32 text-right">New customers</Th>
            <Th className="w-28 text-right">New MRR</Th>
            <Th className="w-32 text-right">Churned MRR</Th>
            <Th className="w-28 text-right">MRR</Th>
            <Th className="w-44">Share of MRR</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.known}:${r.label}`} className="row-hover">
              <Td className={r.known && r.label !== "None" ? "text-ink" : "text-muted"}>
                <span className="flex items-center gap-3">
                  {pictured ? <DimIcon by={by} value={valueOf(r)} known={r.known} /> : null}
                  <span className="min-w-0 font-medium wrap-anywhere">{r.label}</span>
                </span>
              </Td>
              <Td className="num text-right">{r.known ? fmtNum(r.visitors) : "—"}</Td>
              <Td className="num text-right">{r.known ? fmtNum(r.people) : "—"}</Td>
              <Td className="num text-right">{fmtNum(r.customers)}</Td>
              <Td className="num text-right">{money(r.new_mrr)}</Td>
              <Td className="num text-right">{money(r.churned_mrr)}</Td>
              <Td className="num text-right font-semibold text-ink">{money(r.mrr)}</Td>
              <Td>
                <Share part={total.mrr ? r.mrr / total.mrr : null} />
              </Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-semibold">
            <Td>Total</Td>
            <Td className="num text-right">{fmtNum(total.visitors)}</Td>
            <Td className="num text-right">{fmtNum(total.people)}</Td>
            <Td className="num text-right">{fmtNum(total.customers)}</Td>
            <Td className="num text-right">{money(total.new_mrr)}</Td>
            <Td className="num text-right">{money(total.churned_mrr)}</Td>
            <Td className="num text-right">{money(total.mrr)}</Td>
            <Td className="num">
              <span className="block text-right">{fmtPercent(total.mrr ? 1 : null)}</span>
            </Td>
          </tr>
        </tfoot>
      </table>
    </div>
    </div>
  );
}

/** A row's part of all MRR, as a bar and a number. */
const Share = ({ part }: { part: number | null }) => (
  <span className="flex items-center gap-3">
    <span className="h-1 flex-1 rounded-xs bg-brand-soft" aria-hidden="true">
      {part ? <span className="block h-full rounded-xs bg-brand" style={{ width: `max(2px, ${Math.min(1, part) * 100}%)` }} /> : null}
    </span>
    <span className="num w-12 text-right text-muted max-xl:text-small">{fmtPercent(part)}</span>
  </span>
);
