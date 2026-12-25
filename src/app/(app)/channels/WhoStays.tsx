"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { CalendarDays, Refresh } from "@/components/Icons";
import { DimIcon, PICTURED } from "@/components/Marks";
import { wholeMoney } from "@/components/overviewState";
import { setQuery } from "@/components/revenue";
import { Select } from "@/components/Select";
import { Badge, Button, Empty, ErrorNote, Loading, pickerClass, TABLE, Td, Th, useHeld, useLoad, WIDE } from "@/components/ui";
import { AGES, BYS, ENOUGH, firstAge, qualityTotal, rankQuality, valueOf, worth, type Age, type Aged, type By } from "@/components/visitorState";
import { loadQuality } from "@/components/visitors";
import { fmtNum, fmtPercent } from "@/lib/format";

// Channels, "Who stays" (031_channel_quality.sql): everyone who ever started paying, by where they first came from, and
// how that went over their first months. Only customers who started long enough ago count, so a new channel isn't
// marked down for customers who haven't had the time yet.

export function WhoStays({ by, site, currency }: { by: By; site: string | null; currency: string }) {
  const { sb, workspace } = useShell();
  const query = useSearchParams();
  const [picked, setPicked] = useState<Age | null>(() => AGES.find((a) => String(a) === query.get("after")) ?? null);
  const key = `${workspace.id}:${by}:${site ?? ""}`;
  const load = useLoad(() => loadQuality(sb, workspace.id, by, site), key, `stays:${key}`);
  const [held, stale] = useHeld(load.data, `${workspace.id}:${by}`);
  const data = stale && load.error ? null : held;
  if (!data) {
    if (!load.error) return <Loading />;
    return (
      <div className={`${WIDE} space-y-3`}>
        <ErrorNote message={load.error} />
        <Button variant="secondary" onClick={load.reload}>
          <Refresh size={16} />
          Retry
        </Button>
      </div>
    );
  }
  const age = picked ?? firstAge(data);
  const months = age === 1 ? "month" : `${age} months`;
  const total = qualityTotal(data, age);
  if (!total.customers) return <Empty scene="quiet" title="No paying customers yet" />;

  const money = (n: number | null) => (n == null ? "—" : wholeMoney(n, currency));
  const name = BYS.find((b) => b.value === by)!.label;
  const pictured = PICTURED.includes(by);
  const rows = rankQuality(data, age).map((r) => ({ ...r, ...r.after[age], key: `${r.known}:${r.label}`, note: !r.after[age].old ? "Too new" : r.known && r.after[age].old < ENOUGH ? "Few customers" : null }));
  const most = Math.max(...rows.map((r) => worth(r) ?? 0));
  const share = (part: number, of: number) => (of ? part / of : null);

  return (
    <div className={`${WIDE} space-y-4 ${stale ? "stale" : ""}`} aria-busy={stale}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="min-w-0 flex-1 basis-72 text-muted">
          Customers who started at least {age === 1 ? "a month" : months} ago. Worth is what one customer&apos;s MRR adds up to over the first {months}.
        </p>
        <Select
          ariaLabel="How long after they started"
          icon={<CalendarDays size={16} />}
          value={age}
          options={AGES.map((a) => ({ value: a, label: a === 1 ? "First month" : `First ${a} months` }))}
          onChange={(a) => {
            setPicked(a);
            setQuery("after", String(a));
          }}
          className={pickerClass}
        />
      </div>
      <ul className="card xl:hidden" aria-label={name}>
        {[...rows, { ...total, label: "Total", known: true, key: "total", note: null }].map((r) => (
          <li key={r.key} className="space-y-1 border-b border-line px-4 py-3 last:border-b-0 md:px-5">
            <p className="flex flex-wrap items-center gap-x-3 font-medium text-ink">
              {pictured && r.key !== "total" ? <DimIcon by={by} value={valueOf(r)} known={r.known} /> : null}
              <span className="min-w-0 flex-1 wrap-anywhere">{r.label}</span>
              <span className="num">{r.old ? `${money(worth(r))} worth` : "—"}</span>
            </p>
            <p className="num text-small text-muted">
              {r.old ? `${fmtNum(r.kept)} of ${fmtNum(r.old)} still paying (${fmtPercent(share(r.kept, r.old))}), ${fmtPercent(share(r.mrr, r.start_mrr))} of MRR kept, ${money(r.start_mrr / r.old)} at first` : `${fmtNum(r.customers)} newer ${r.customers === 1 ? "customer" : "customers"}`}
            </p>
            {r.note ? <Badge>{r.note}</Badge> : null}
            {r.key !== "total" && r.old ? <Bar part={share(worth(r)!, most)} /> : null}
          </li>
        ))}
      </ul>
      <div className="card hidden xl:block">
        <table className={TABLE}>
          <thead>
            <tr>
              <Th>{name}</Th>
              <Th className="w-28 text-right">Customers</Th>
              <Th className="w-32 text-right">First MRR each</Th>
              <Th className="w-44 text-right">Still paying</Th>
              <Th className="w-28 text-right">MRR kept</Th>
              <Th className="w-28 text-right">Worth each</Th>
              <Th className="w-40">
                <span className="sr-only">Worth compared with the others</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="row-hover">
                <Td className={r.known && r.label !== "None" ? "text-ink" : "text-muted"}>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {pictured ? <DimIcon by={by} value={valueOf(r)} known={r.known} /> : null}
                    <span className="min-w-0 font-medium wrap-anywhere">{r.label}</span>
                    {r.note ? <Badge>{r.note}</Badge> : null}
                  </span>
                </Td>
                <Numbers customers={r.customers} a={r} money={money} />
                <Td>
                  <Bar part={share(worth(r) ?? 0, most)} />
                </Td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <Td>Total</Td>
              <Numbers customers={total.customers} a={total} money={money} />
              <Td>{null}</Td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function Numbers({ customers, a, money }: { customers: number; a: Aged; money: (n: number | null) => string }) {
  return (
    <>
      <Td className="num text-right">{fmtNum(customers)}</Td>
      <Td className="num text-right">{money(a.old ? a.start_mrr / a.old : null)}</Td>
      <Td className="num text-right">
        {a.old ? (
          <>
            {fmtPercent(a.kept / a.old)}
            <span className="ml-2 text-small font-normal text-muted">
              {fmtNum(a.kept)} of {fmtNum(a.old)}
            </span>
          </>
        ) : (
          "—"
        )}
      </Td>
      <Td className="num text-right">{fmtPercent(a.start_mrr ? a.mrr / a.start_mrr : null)}</Td>
      <Td className="num text-right font-semibold text-ink">{money(worth(a))}</Td>
    </>
  );
}

/** How a row's worth compares with the best one. */
const Bar = ({ part }: { part: number | null }) => (
  <span className="block h-1 rounded-xs bg-brand-soft" aria-hidden="true">
    {part ? <span className="block h-full rounded-xs bg-brand" style={{ width: `max(2px, ${Math.min(1, part) * 100}%)` }} /> : null}
  </span>
);
