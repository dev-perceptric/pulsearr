"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { RangePicker } from "@/components/RangePicker";
import { setQuery, useRange, useSources } from "@/components/revenue";
import { useSiteIntro } from "@/components/SiteIntro";
import { useSitePick } from "@/components/SitePicker";
import { Avatar, Button, ErrorNote, Loading, Page, Segmented, Td, Th, useLoad, WIDE } from "@/components/ui";
import { Otto } from "@/components/Otto";
import { BYS, channelTotal, podium, type By, type ChannelRow } from "@/components/visitorState";
import { loadChannels, useSites } from "@/components/visitors";
import { fmtMoneyExact, fmtNum, fmtPercent, fromMinor } from "@/lib/format";

// Revenue by where customers first came from (docs/m7-visitors.md). Every customer is in exactly one row, "Unknown"
// when no visit before they became a customer was seen, so the MRR columns add up to Revenue's. With one website picked, only
// customers first seen on it count. The three that bring the most MRR stand on a podium above the table.

export function ChannelsScreen() {
  const { sb, workspace } = useShell();
  const sites = useSites(sb, workspace.id);
  const intro = useSiteIntro(sites, "revenue", "See which channels bring revenue");
  const [site, picker] = useSitePick(sites);
  const currency = (useSources(sb, workspace.id).data?.currency ?? "usd").toUpperCase();
  const [range, setRange, now] = useRange();
  const query = useSearchParams();
  const [by, setBy] = useState<By>(() => BYS.find((b) => b.value === query.get("by"))?.value ?? "channel");
  const key = `${by}:${range.from}:${range.to}:${site ?? ""}`;
  const load = useLoad(() => loadChannels(sb, workspace.id, by, range, site), `${workspace.id}:${key}`, `channels:${workspace.id}:${key}`);
  const rows = load.data;
  const total = channelTotal(rows ?? []);
  const money = (n: number) => fmtMoneyExact(fromMinor(n, currency), currency);
  return (
    <Page
      title="Channels"
      actions={
        intro ? undefined : (
          <>
            {picker}
            <RangePicker range={range} now={now} onChange={setRange} />
          </>
        )
      }
      toolbar={
        intro ? undefined : (
          <Segmented
            label="Group by"
            value={by}
            options={BYS}
            onChange={(v) => {
              setBy(v);
              setQuery("by", v);
            }}
          />
        )
      }
    >
      {intro ??
        (!rows ? (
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
        ) : !rows.length ? (
          <p className={`${WIDE} py-12 text-center text-[15px] text-muted`}>No visitors or customers in this range</p>
        ) : (
          <div className={`${WIDE} space-y-6`}>
          <Podium top={podium(rows)} money={money} />
          <ul className="card md:hidden" aria-label={BYS.find((b) => b.value === by)!.label}>
            {[...rows.map((r) => ({ ...r, key: `${r.known}:${r.label}` })), { ...total, label: "Total", known: true, key: "total" }].map((r) => (
              <li key={r.key} className="space-y-1 border-b border-line px-4 py-3 last:border-b-0">
                <p className="flex flex-wrap items-center gap-x-3 text-[15px] leading-6 font-semibold text-ink">
                  {r.key === "total" ? null : <Avatar square label={r.label} size={28} />}
                  <span className={`min-w-0 flex-1 wrap-anywhere ${r.key === "total" ? "font-medium" : ""}`}>{r.label}</span>
                  <span className="num">{money(r.mrr)}</span>
                </p>
                <p className="num text-[13px] leading-[18px] text-muted">
                  {[r.known && r.visitors != null ? `${fmtNum(r.visitors)} ${r.visitors === 1 ? "visitor" : "visitors"}` : "", `${fmtNum(r.customers)} new ${r.customers === 1 ? "customer" : "customers"}`, `${money(r.new_mrr)} new MRR`, r.churned_mrr ? `${money(r.churned_mrr)} churned` : ""].filter(Boolean).join(", ")}
                </p>
              </li>
            ))}
          </ul>
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr>
                  <Th>{BYS.find((b) => b.value === by)!.label}</Th>
                  <Th className="w-24 text-right">Visitors</Th>
                  <Th className="w-24 text-right">Identified</Th>
                  <Th className="w-40 text-right">New customers</Th>
                  <Th className="w-32 text-right">New MRR</Th>
                  <Th className="w-36 text-right">Churned MRR</Th>
                  <Th className="w-32 text-right">MRR</Th>
                  <Th className="w-24 text-right">Share</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.known}:${r.label}`} className="row-hover">
                    <Td className={r.known && r.label !== "None" ? "text-ink" : "text-muted"}>
                      <span className="flex items-center gap-3">
                        <Avatar square label={r.label} size={32} />
                        <span className="min-w-0 text-[15px] font-semibold wrap-anywhere">{r.label}</span>
                      </span>
                    </Td>
                    <Td className="num text-right">{r.known ? fmtNum(r.visitors) : "—"}</Td>
                    <Td className="num text-right">{r.known ? fmtNum(r.people) : "—"}</Td>
                    <Td className="num text-right">{fmtNum(r.customers)}</Td>
                    <Td className="num text-right">{money(r.new_mrr)}</Td>
                    <Td className="num text-right">{money(r.churned_mrr)}</Td>
                    <Td className="num text-right font-black text-ink">{money(r.mrr)}</Td>
                    <Td className="num text-right text-muted">{fmtPercent(total.mrr ? r.mrr / total.mrr : null)}</Td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-black">
                  <Td>Total</Td>
                  <Td className="num text-right">{fmtNum(total.visitors)}</Td>
                  <Td className="num text-right">{fmtNum(total.people)}</Td>
                  <Td className="num text-right">{fmtNum(total.customers)}</Td>
                  <Td className="num text-right">{money(total.new_mrr)}</Td>
                  <Td className="num text-right">{money(total.churned_mrr)}</Td>
                  <Td className="num text-right">{money(total.mrr)}</Td>
                  <Td className="num text-right">{fmtPercent(total.mrr ? 1 : null)}</Td>
                </tr>
              </tfoot>
            </table>
          </div>
          </div>
        ))}
    </Page>
  );
}

// First in the middle, second on the left, third on the right.
const STEPS = [
  { place: 1, look: "bg-silver", edge: "var(--silver-deep)", height: 104 },
  { place: 0, look: "bg-sun", edge: "var(--sun-deep)", height: 128 },
  { place: 2, look: "bg-bronze", edge: "var(--bronze-deep)", height: 84 },
];

function Podium({ top, money }: { top: ChannelRow[]; money: (n: number) => string }) {
  if (top.length < 3) return null;
  return (
    <ol className="mx-auto flex max-w-2xl items-end gap-2 md:gap-4" aria-label="Most MRR">
      {STEPS.map(({ place, look, edge, height }) => {
        const r = top[place]!;
        return (
          <li key={place} className="flex min-w-0 flex-1 flex-col items-center text-center" style={{ order: place === 0 ? 1 : place === 1 ? 0 : 2 }}>
            {place === 0 ? <Otto mood="cheer" size={112} className="relative z-10 -mb-2.5" /> : <span className="mb-2.5"><Avatar square label={r.label} size={48} /></span>}
            <div className={`podium w-full px-2 pt-3 pb-4 text-ink ${look}`} style={{ minHeight: height, "--edge": edge } as React.CSSProperties}>
              <p className="text-[15px] leading-5 font-semibold wrap-anywhere">{r.label}</p>
              <p className="num text-[18px] leading-7 font-black wrap-anywhere md:text-[22px]">{money(r.mrr)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
