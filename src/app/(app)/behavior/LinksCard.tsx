"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { filterKey, type Filters } from "@/components/breakdownState";
import { wholeMoney } from "@/components/overviewState";
import { LoadError } from "@/components/StripeGate";
import { CardHead, TABLE, Td, Th, useHeld, useLoad } from "@/components/ui";
import { loadLinks } from "@/components/visitors";
import { fmtNum } from "@/lib/format";
import type { Range } from "@/lib/ranges";

const TOP = 10;

/** The links that take people to other websites, most used first. Nothing until one is used. */
export function LinksCard({ range, site, filters, currency, stripe }: { range: Range; site: string | null; filters: Filters; currency: string; stripe: boolean }) {
  const { sb, workspace } = useShell();
  const [all, setAll] = useState(false);
  const key = `links:${workspace.id}:${range.from}:${range.to}:${site ?? ""}:${filterKey(filters)}`;
  const { data, error, reload } = useLoad(() => loadLinks(sb, workspace.id, range, site, filters), key, key);
  const [held, stale] = useHeld(data, workspace.id);
  if (error && !data) return <LoadError message={error} onRetry={reload} />;
  if (!held?.rows.length) return null;
  const shown = all ? held.rows : held.rows.slice(0, TOP);
  const more = held.rows.length > shown.length;
  return (
    <section className={`card ${stale ? "stale" : ""}`} aria-labelledby="links-title" aria-busy={stale}>
      <CardHead id="links-title" title="Links to other websites" />
      <ul className="md:hidden" aria-label="Links">
        {shown.map((r) => (
          <li key={r.to} className="space-y-1 border-b border-line px-4 py-3 last:border-b-0">
            <span className="flex items-baseline gap-3">
              <span className="min-w-0 flex-1 font-medium wrap-anywhere text-ink">{r.to}</span>
              {stripe ? <span className="num font-semibold text-ink">{wholeMoney(r.new_mrr, currency)}</span> : null}
            </span>
            <span className="num flex flex-wrap gap-x-4 gap-y-1 text-small text-muted">
              <span>Visitors <span className="text-ink">{fmtNum(r.visitors)}</span></span>
              <span>Clicks <span className="text-ink">{fmtNum(r.clicks)}</span></span>
            </span>
          </li>
        ))}
      </ul>
      <table className={`${TABLE} hidden md:table`}>
        <thead>
          <tr>
            <Th>Link</Th>
            <Th className="w-28 text-right">Visitors</Th>
            <Th className="w-28 text-right">Clicks</Th>
            {stripe ? <Th className="w-28 text-right">New MRR</Th> : null}
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.to}>
              <Td className="font-medium wrap-anywhere text-ink">{r.to}</Td>
              <Td className="num text-right">{fmtNum(r.visitors)}</Td>
              <Td className="num text-right">{fmtNum(r.clicks)}</Td>
              {stripe ? <Td className="num text-right font-semibold text-ink">{wholeMoney(r.new_mrr, currency)}</Td> : null}
            </tr>
          ))}
        </tbody>
      </table>
      {more || held.total > held.rows.length ? (
        <div className="num flex min-h-12 flex-wrap items-center gap-x-4 border-t border-line px-4 md:px-5">
          {more ? (
            <button type="button" className="tap min-h-12 rounded-xs font-medium text-brand hover:underline" onClick={() => setAll(true)}>
              Show all {fmtNum(held.rows.length)}
            </button>
          ) : null}
          {held.total > held.rows.length ? <span className="text-muted">The top {fmtNum(held.rows.length)} of {fmtNum(held.total)} links</span> : null}
        </div>
      ) : null}
    </section>
  );
}
