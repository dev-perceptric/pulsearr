"use client";

import { Link } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { filterKey, filterText, type Dim, type Filters } from "@/components/breakdownState";
import { customerPath } from "@/components/customerState";
import type { Buyer, Buyers as List } from "@/components/exploreState";
import { Refresh } from "@/components/Icons";
import { Modal } from "@/components/Overlay";
import { wholeMoney } from "@/components/overviewState";
import { Avatar, Button, Email, ErrorNote, Loading, useLoad } from "@/components/ui";
import { loadBuyers } from "@/components/visitors";
import { fmtDate, fmtNum } from "@/lib/format";
import type { Range } from "@/lib/ranges";

/** The new customers a number counts, most new MRR first. Each opens their own page. */
export function Buyers({ range, site, filters, currency, onClose }: { range: Range; site: string | null; filters: Filters; currency: string; onClose: () => void }) {
  const { sb, workspace } = useShell();
  const key = `buyers:${workspace.id}:${range.from}:${range.to}:${site ?? ""}:${filterKey(filters)}`;
  const { data, error, reload } = useLoad<List>(() => loadBuyers(sb, workspace.id, range, site, filters), key, key);
  const picked = (Object.entries(filters) as [Dim, string | null][]).map(([by, v]) => filterText(by, v));
  return (
    <Modal wide title="New customers" onClose={onClose}>
      {picked.length ? <p className="wrap-anywhere text-muted">{picked.join(", ")}</p> : null}
      {data ? (
        <>
          <p className="num font-medium">
            {fmtNum(data.total)} {data.total === 1 ? "customer" : "customers"}, {wholeMoney(data.new_mrr, currency)} new MRR
          </p>
          <BuyerRows rows={data.rows} currency={currency} />
          {data.total > data.rows.length ? <p className="num text-muted">The first {fmtNum(data.rows.length)}</p> : null}
        </>
      ) : error ? (
        <div className="space-y-3">
          <ErrorNote message={error} />
          <Button variant="secondary" onClick={reload}>
            <Refresh size={16} />
            Retry
          </Button>
        </div>
      ) : (
        <Loading />
      )}
    </Modal>
  );
}

/** New customers in a dialog, one a row. Each opens their own page. */
export const BuyerRows = ({ rows, currency }: { rows: Buyer[]; currency: string }) => (
  <ul className="-mx-3">
    {rows.map((r) => (
      <li key={`${r.source_id}:${r.customer_id}:${r.day}`}>
        <Link href={customerPath(r.source_id, r.customer_id)} className="row-hover flex min-h-12 items-center gap-3 rounded-xs px-3 py-2">
          <Avatar label={r.name} size={32} />
          <span className="min-w-0 flex-1">
            <span className="block font-medium wrap-anywhere text-ink">{r.name}</span>
            <span className="block text-small wrap-anywhere text-muted">{r.email ? <Email>{r.email}</Email> : (r.source ?? "No visit seen")}</span>
          </span>
          <span className="num text-right">
            <span className="block font-semibold text-ink">{wholeMoney(r.new_mrr, currency)}</span>
            <span className="block text-small text-muted">{fmtDate(r.day)}</span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
);
