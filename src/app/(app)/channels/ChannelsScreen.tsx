"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { RangePicker } from "@/components/RangePicker";
import { setQuery, useRange, useSources } from "@/components/revenue";
import { useSiteIntro } from "@/components/SiteIntro";
import { Button, ErrorNote, Loading, Page, Segmented, Td, Th, useLoad, WIDE } from "@/components/ui";
import { BYS, channelTotal, type By } from "@/components/visitorState";
import { loadChannels, useSites } from "@/components/visitors";
import { fmtMoneyExact, fmtNum, fmtPercent, fromMinor } from "@/lib/format";

// Revenue by where customers first came from (docs/m7-visitors.md). Every customer is in exactly one row, "Unknown"
// when no visit before they became a customer was seen, so the MRR columns add up to the dashboard's.

export function ChannelsScreen() {
  const { sb, workspace } = useShell();
  const intro = useSiteIntro(useSites(sb, workspace.id), "revenue", "See which channels bring revenue");
  const currency = (useSources(sb, workspace.id).data?.currency ?? "usd").toUpperCase();
  const [range, setRange, now] = useRange();
  const [by, setBy] = useState<By>(() => {
    const v = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("by");
    return BYS.find((b) => b.value === v)?.value ?? "channel";
  });
  const key = `${by}:${range.from}:${range.to}`;
  const load = useLoad(() => loadChannels(sb, workspace.id, by, range), `${workspace.id}:${key}`, `channels:${workspace.id}:${key}`);
  const rows = load.data;
  const total = channelTotal(rows ?? []);
  const money = (n: number) => fmtMoneyExact(fromMinor(n, currency), currency);
  return (
    <Page
      title="Channels"
      actions={intro ? undefined : <RangePicker range={range} now={now} onChange={setRange} />}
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
          <p className={`${WIDE} py-12 text-center text-[14px] text-muted`}>No visitors or customers in this range</p>
        ) : (
          <>
          <ul className="border border-line md:hidden" aria-label={BYS.find((b) => b.value === by)!.label}>
            {[...rows.map((r) => ({ ...r, key: `${r.known}:${r.label}` })), { ...total, label: "Total", known: true, key: "total" }].map((r) => (
              <li key={r.key} className="space-y-1 border-b border-line px-4 py-3 last:border-b-0">
                <p className="flex flex-wrap items-baseline gap-x-3 text-[14px] leading-5 text-ink">
                  <span className={`min-w-0 flex-1 wrap-anywhere ${r.key === "total" ? "font-medium" : ""}`}>{r.label}</span>
                  <span className="num">{money(r.mrr)}</span>
                </p>
                <p className="num text-[12px] leading-4 text-muted">
                  {[r.known && r.visitors != null ? `${fmtNum(r.visitors)} ${r.visitors === 1 ? "visitor" : "visitors"}` : "", `${fmtNum(r.customers)} new ${r.customers === 1 ? "customer" : "customers"}`, `${money(r.new_mrr)} new MRR`, r.churned_mrr ? `${money(r.churned_mrr)} churned` : ""].filter(Boolean).join(", ")}
                </p>
              </li>
            ))}
          </ul>
          <div className={`${WIDE} hidden overflow-x-auto border border-line md:block`}>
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
                    <Td className={`wrap-anywhere ${r.known && r.label !== "None" ? "text-ink" : "text-muted"}`}>{r.label}</Td>
                    <Td className="num text-right">{r.known ? fmtNum(r.visitors) : "—"}</Td>
                    <Td className="num text-right">{r.known ? fmtNum(r.people) : "—"}</Td>
                    <Td className="num text-right">{fmtNum(r.customers)}</Td>
                    <Td className="num text-right">{money(r.new_mrr)}</Td>
                    <Td className="num text-right">{money(r.churned_mrr)}</Td>
                    <Td className="num text-right text-ink">{money(r.mrr)}</Td>
                    <Td className="num text-right text-muted">{fmtPercent(total.mrr ? r.mrr / total.mrr : null)}</Td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-medium">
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
          </>
        ))}
    </Page>
  );
}
