"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Link } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { customerPath, customersCsv, optionFrom, SORTS, STATUS_FILTERS, STATUS_LABEL, statusTone, type CustomerRow, type Sort, type StatusFilter } from "@/components/customerState";
import { Download } from "@/components/Icons";
import { loadCustomers, setQuery, useSources } from "@/components/revenue";
import { Select } from "@/components/Select";
import { dashboardState } from "@/components/sourceState";
import { LoadError, StripeGate } from "@/components/StripeGate";
import { notify } from "@/components/Undo";
import { Avatar, Badge, Button, Email, Empty, Loading, Page, pickerClass, Search, TABLE, Td, Th, useHeld, useLoad, WIDE } from "@/components/ui";
import { localDay } from "@/lib/chart";
import { fmtDate, fmtMoney, fmtNum, fromMinor } from "@/lib/format";
import { today } from "@/lib/ranges";

// Every customer (docs/m2-plan.md section 1): search, status and sort at the top, kept in the address, then the matches
// with their plans and MRR. Export saves every match, not only the ones on screen.

const PAGE = 50;

export function CustomersScreen() {
  const { sb, workspace } = useShell();
  const src = useSources(sb, workspace.id);
  const live = src.data ? dashboardState(src.data.sources) === "live" : false;
  const query = useSearchParams();
  const [typed, setTyped] = useState(() => query.get("q") ?? "");
  const [search, setSearch] = useState(typed);
  const [status, setStatus] = useState<StatusFilter>(() => optionFrom(query.toString(), "status", STATUS_FILTERS));
  const [sort, setSort] = useState<Sort>(() => optionFrom(query.toString(), "sort", SORTS));
  const [shown, setShown] = useState(PAGE);
  const [saving, setSaving] = useState(false);

  // The search runs once the typing pauses.
  useEffect(() => {
    if (typed.trim() === search) return;
    const t = setTimeout(() => {
      setSearch(typed.trim());
      setShown(PAGE);
      setQuery("q", typed.trim() || null);
    }, 250);
    return () => clearTimeout(t);
  }, [typed, search]);

  const key = `customers:${workspace.id}:${live}:${status}:${sort}:${shown}:${search}`;
  const load = useLoad(async () => (live ? loadCustomers(sb, workspace.id, { search, status, sort, limit: shown }) : null), key, key);
  const [held, stale] = useHeld(load.data, workspace.id);
  const data = stale && load.error ? null : held;
  const code = (src.data?.currency ?? "usd").toUpperCase();

  async function save() {
    setSaving(true);
    try {
      const all = await loadCustomers(sb, workspace.id, { search, status, sort });
      const url = URL.createObjectURL(new Blob([customersCsv(all.rows, code)], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `customers-${today()}.csv`;
      a.click();
      // Some browsers read the file after the click returns.
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      notify("Couldn't export your customers.", { label: "Retry", run: () => void save() });
    }
    setSaving(false);
  }

  return (
    <Page
      title="Customers"
      badge={live && data ? <span className="num text-muted">{fmtNum(data.total)}</span> : undefined}
      actions={
        live ? (
          <Button variant="secondary" onClick={() => void save()} disabled={!data?.total} busy={saving}>
            <Download size={16} />
            Export
          </Button>
        ) : undefined
      }
      toolbar={
        live ? (
          <>
            <Select
              ariaLabel="Status"
              lead="Status"
              value={status}
              options={STATUS_FILTERS}
              onChange={(v) => {
                setStatus(v);
                setShown(PAGE);
                setQuery("status", v === "all" ? null : v);
              }}
              className={pickerClass}
            />
            <Select
              ariaLabel="Sort by"
              lead="Sort by"
              value={sort}
              options={SORTS}
              onChange={(v) => {
                setSort(v);
                setShown(PAGE);
                setQuery("sort", v === "mrr" ? null : v);
              }}
              className={pickerClass}
            />
            {data ? <p className="num text-muted">{fmtMoney(fromMinor(data.mrr, code), code)} MRR</p> : null}
            <div className="max-lg:w-full lg:ml-auto">
              <Search value={typed} onChange={setTyped} placeholder="Name, email or customer ID" />
            </div>
          </>
        ) : undefined
      }
    >
      <StripeGate src={src} scene="people" title="Connect Stripe to see your customers" skeleton={<Loading />}>
        {() =>
          !data ? (
            load.error ? (
              <LoadError message={load.error} onRetry={load.reload} />
            ) : (
              <Loading />
            )
          ) : !data.rows.length ? (
            search || status !== "all" ? <Empty scene="search" title="Nobody matches" /> : <Empty scene="waiting" title="No customers yet" />
          ) : (
            <div className={`${WIDE} ${stale ? "stale" : ""}`} aria-busy={stale}>
              <Rows rows={data.rows} money={(n) => fmtMoney(fromMinor(n, code), code)} />
              {data.total > data.rows.length ? (
                <div className="flex justify-center pt-4">
                  <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)} busy={stale}>
                    Show more
                  </Button>
                </div>
              ) : null}
            </div>
          )
        }
      </StripeGate>
    </Page>
  );
}

function Rows({ rows, money }: { rows: CustomerRow[]; money: (n: number) => string }) {
  return (
    <>
      <ul className="card lg:hidden" aria-label="Customers">
        {rows.map((r) => (
          <li key={`${r.source_id}:${r.customer_id}`} className="border-b border-line last:border-b-0">
            <Link href={customerPath(r.source_id, r.customer_id)} className="row-hover block space-y-1 px-4 py-3 md:px-5">
              <Who r={r} />
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-11 text-small text-muted">
                <Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status]}</Badge>
                {r.plans.length ? <span className="min-w-0 wrap-anywhere">{r.plans.join(", ")}</span> : null}
                <span className="num ml-auto text-body text-ink">{money(r.mrr)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="card hidden lg:block">
        <table className={TABLE}>
          <thead>
            <tr>
              <Th>Customer</Th>
              <Th className="w-36">Status</Th>
              <Th className="w-56">Plan</Th>
              <Th className="w-36">Customer since</Th>
              <Th className="w-28 text-right">MRR</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.source_id}:${r.customer_id}`} className="row-hover row-link">
                <Td>
                  <Link href={customerPath(r.source_id, r.customer_id)} className="cover block rounded-xs">
                    <Who r={r} />
                  </Link>
                </Td>
                <Td>
                  <Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status]}</Badge>
                </Td>
                <Td className="wrap-anywhere">{r.plans.join(", ") || "—"}</Td>
                <Td className="num whitespace-nowrap text-muted">{r.since ? fmtDate(localDay(r.since)) : "—"}</Td>
                <Td className="num text-right">{money(r.mrr)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Who({ r }: { r: CustomerRow }) {
  const name = r.name ?? r.email ?? r.customer_id;
  return (
    <span className="flex items-center gap-3">
      <Avatar label={name} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block font-medium wrap-anywhere text-ink">{name}</span>
        {r.name && r.email ? <span className="block text-small wrap-anywhere text-muted"><Email>{r.email}</Email></span> : null}
      </span>
    </span>
  );
}
