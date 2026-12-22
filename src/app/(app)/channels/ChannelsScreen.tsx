"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { Refresh } from "@/components/Icons";
import { DIM_ICONS, DimIcon } from "@/components/Marks";
import { RangePicker } from "@/components/RangePicker";
import { setQuery, useRange, useSources } from "@/components/revenue";
import { useSiteIntro } from "@/components/SiteIntro";
import { useSitePick } from "@/components/SitePicker";
import { Button, Empty, ErrorNote, Loading, Page, Segmented, Td, Th, useLoad, WIDE } from "@/components/ui";
import { BYS, channelTotal, podium, type By, type ChannelRow } from "@/components/visitorState";
import { loadChannels, useSites } from "@/components/visitors";
import { fmtMoneyExact, fmtNum, fmtPercent, fromMinor } from "@/lib/format";

// Revenue by where customers first came from (docs/m7-visitors.md). Every customer is in exactly one row, "Unknown"
// when no visit before they became a customer was seen, so the MRR columns add up to Revenue's. With one website picked, only
// customers first seen on it count. The three that bring the most MRR stand on a blue band above the table.

export function ChannelsScreen() {
  const { sb, workspace } = useShell();
  const sites = useSites(sb, workspace.id);
  const intro = useSiteIntro(sites, "channels", "See which channels bring revenue");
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
            options={BYS.map((b) => ({ ...b, icon: icon(b.value) }))}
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
          <div className={`${WIDE} space-y-6`}>
          <Podium top={podium(rows)} by={by} money={money} />
          <ul className="card md:hidden" aria-label={BYS.find((b) => b.value === by)!.label}>
            {[...rows.map((r) => ({ ...r, key: `${r.known}:${r.label}` })), { ...total, label: "Total", known: true, key: "total" }].map((r) => (
              <li key={r.key} className="space-y-1 border-b border-line px-4 py-3 last:border-b-0">
                <p className="flex flex-wrap items-center gap-x-3 text-[15px] leading-6 font-medium text-ink">
                  {r.key !== "total" ? <DimIcon by={by} value={valueOf(r)} known={r.known} /> : null}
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
                        <DimIcon by={by} value={valueOf(r)} known={r.known} />
                        <span className="min-w-0 text-[15px] font-medium wrap-anywhere">{r.label}</span>
                      </span>
                    </Td>
                    <Td className="num text-right">{r.known ? fmtNum(r.visitors) : "—"}</Td>
                    <Td className="num text-right">{r.known ? fmtNum(r.people) : "—"}</Td>
                    <Td className="num text-right">{fmtNum(r.customers)}</Td>
                    <Td className="num text-right">{money(r.new_mrr)}</Td>
                    <Td className="num text-right">{money(r.churned_mrr)}</Td>
                    <Td className="num text-right font-semibold text-ink">{money(r.mrr)}</Td>
                    <Td className="num text-right text-muted">{fmtPercent(total.mrr ? r.mrr / total.mrr : null)}</Td>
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

const icon = (by: By) => {
  const I = DIM_ICONS[by];
  return <I size={16} className="max-sm:hidden" />;
};
const valueOf = (r: { label: string; known: boolean }) => (r.known && r.label !== "None" ? r.label : null);

/** The three that bring the most MRR, on the blue band. */
function Podium({ top, by, money }: { top: ChannelRow[]; by: By; money: (n: number) => string }) {
  if (top.length < 3) return null;
  return (
    <ol className="band grid gap-x-6 gap-y-4 px-5 py-5 sm:grid-cols-3 md:px-6" aria-label="Most MRR">
      {top.map((r, i) => (
        <li key={r.label} className="min-w-0">
          <p className="flex items-center gap-2 text-[14px] leading-5 text-on-blue">
            <span className="num">{i + 1}</span>
            <span className={by === "source" ? "flex rounded-xs bg-panel p-0.5 text-ink" : "flex"}>
              <DimIcon by={by} value={r.label} className="" />
            </span>
            <span className="min-w-0 wrap-anywhere">{r.label}</span>
          </p>
          <p className="num mt-0.5 text-[26px] leading-9 font-medium tracking-[-0.025em] wrap-anywhere md:text-[30px]">{money(r.mrr)}</p>
        </li>
      ))}
    </ol>
  );
}
