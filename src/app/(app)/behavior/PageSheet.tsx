"use client";

import { useShell } from "@/components/AppShell";
import { filterKey, filterText, type Dim, type Filters } from "@/components/breakdownState";
import { MetricChart } from "@/components/Chart";
import { Modal } from "@/components/Overlay";
import { wholeMoney } from "@/components/overviewState";
import type { Way } from "@/components/pagesState";
import { rangeText } from "@/components/RangePicker";
import { LoadError } from "@/components/StripeGate";
import { Loading, useLoad } from "@/components/ui";
import { loadPage } from "@/components/visitors";
import { openPeriod } from "@/lib/chart";
import { fmtLong, fmtNum, fmtPercent } from "@/lib/format";
import { today, type Range } from "@/lib/ranges";
import { BuyerRows } from "../overview/explore/Buyers";

/** One page: its numbers, its days, where people were before and after it, and who paid having seen it. */
export function PageSheet({ path, range, site, filters, currency, stripe, onOpen, onClose }: { path: string; range: Range; site: string | null; filters: Filters; currency: string; stripe: boolean; onOpen: (path: string) => void; onClose: () => void }) {
  const { sb, workspace } = useShell();
  const key = `page:${workspace.id}:${range.from}:${range.to}:${site ?? ""}:${filterKey(filters)}:${path}`;
  const { data, error, reload } = useLoad(() => loadPage(sb, workspace.id, path, range, site, filters), key, key);
  const picked = (Object.entries(filters) as [Dim, string | null][]).map(([by, v]) => filterText(by, v));
  const views = (v: number | null) => fmtNum(v, 0);
  return (
    <Modal wide title={path} onClose={onClose}>
      <p className="num wrap-anywhere text-muted">{[rangeText(range), ...picked].join(", ")}</p>
      {data ? (
        <div className="space-y-6">
          <dl className="num flex flex-wrap gap-x-8 gap-y-3">
            {[["Visitors", views(data.visitors)], ["Views", views(data.views)], ...(data.seconds !== null ? [["Time on page", fmtLong(data.seconds)]] : []), ...(stripe ? [["New MRR", wholeMoney(data.new_mrr, currency)]] : [])].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="text-title text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          {data.views ? (
            <>
              <section aria-label="Views a day" className="space-y-2">
                <h3 className="font-medium">Views a day</h3>
                <MetricChart periods={data.days.map((d) => d.day)} values={data.days.map((d) => d.views)} bars visits name="Views" interval="day" open={openPeriod(data.days.map((d) => d.day), "day", today())} format={views} label={`Views of ${path} a day`} height={180} />
              </section>
              <div className="grid gap-6 sm:grid-cols-2">
                <Ways title="Before this page" ways={data.before} end="Started here" onOpen={onOpen} />
                <Ways title="After this page" ways={data.after} end="Left" onOpen={onOpen} />
              </div>
            </>
          ) : null}
          {stripe ? (
            <section aria-label="New customers" className="space-y-2">
              <h3 className="num font-medium">{data.customers ? `${fmtNum(data.customers)} new ${data.customers === 1 ? "customer" : "customers"} saw this page` : "No new customers saw this page"}</h3>
              <BuyerRows rows={data.rows} currency={currency} />
              {data.customers > data.rows.length ? <p className="num text-muted">The first {fmtNum(data.rows.length)}</p> : null}
            </section>
          ) : null}
        </div>
      ) : error ? (
        <LoadError message={error} onRetry={reload} />
      ) : (
        <Loading />
      )}
    </Modal>
  );
}

function Ways({ title, ways, end, onOpen }: { title: string; ways: Way[]; end: string; onOpen: (path: string) => void }) {
  return (
    <section aria-label={title}>
      <h3 className="font-medium">{title}</h3>
      <ul>
        {ways.map((w) => (
          <li key={w.path ?? ""} className="flex min-h-9 items-center gap-3 border-b border-line py-1 last:border-b-0">
            {w.path === null ? (
              <span className="min-w-0 flex-1 text-muted">{end}</span>
            ) : (
              <button type="button" onClick={() => onOpen(w.path!)} className="tap min-w-0 flex-1 rounded-xs text-left wrap-anywhere text-ink hover:underline">
                {w.path}
              </button>
            )}
            <span className="num">{fmtPercent(w.share)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
