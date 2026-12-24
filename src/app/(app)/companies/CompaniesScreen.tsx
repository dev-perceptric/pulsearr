"use client";

import { Link } from "@/components/AppLink";
import { useCallback, useEffect, useState } from "react";
import { useShell } from "@/components/AppShell";
import { COMPANIES_MOST, COMPANIES_PAGE, loadCompanies, setCompanies } from "@/components/companies";
import { COMPANY_SHOWS, companyName, sizeRange, stageOf, type CompanyRow, type CompanyShow } from "@/components/companyState";
import { Bell, Building, Refresh } from "@/components/Icons";
import { isAdmin } from "@/components/shellState";
import { useSiteIntro } from "@/components/SiteIntro";
import { ToolIntro } from "@/components/ToolIntro";
import { notify } from "@/components/Undo";
import { Avatar, Badge, Button, buttonClass, Empty, ErrorNote, Loading, Page, Search, Segmented, TABLE, Td, Th, WIDE } from "@/components/ui";
import { usePlan } from "@/components/usePlan";
import { useSites } from "@/components/visitors";
import { fmtAgo, fmtNum } from "@/lib/format";
import { hasCompanies, type PlanStatus } from "@/lib/planStatus";

// The companies behind the team's visitors (docs/plans.md), the likeliest buyers first. Off until an owner or admin turns
// it on, because it sends visitors' addresses to a data provider.

export function CompaniesScreen() {
  const { sb, workspace } = useShell();
  const { status, error, reload } = usePlan();
  const sites = useSites(sb, workspace.id);
  const intro = useSiteIntro(sites, "team", "See which companies visit");
  const [show, setShow] = useState<CompanyShow>("all");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearch(typed.trim()), 250);
    return () => clearTimeout(t);
  }, [typed]);
  const wait = !status ? (
    error ? (
      <div className={`${WIDE} space-y-3`}>
        <ErrorNote message={error} />
        <Button variant="secondary" onClick={reload}>
          <Refresh size={16} />
          Retry
        </Button>
      </div>
    ) : (
      <Loading />
    )
  ) : null;
  const block = wait ?? (!hasCompanies(status) ? <NotInPlan s={status!} /> : (intro ?? (status!.on ? null : <TurnOn s={status!} />)));
  return (
    <Page
      title="Companies"
      toolbar={
        block ? undefined : (
          <>
            <Segmented label="Show" value={show} options={COMPANY_SHOWS} onChange={setShow} />
            <div className="max-lg:w-full lg:ml-auto">
              <Search value={typed} onChange={setTyped} placeholder="Company or domain" />
            </div>
          </>
        )
      }
    >
      {block ?? (
        <>
          {status!.named >= status!.namedLimit ? <Full s={status!} /> : null}
          <List key={workspace.id} show={show} search={search} />
        </>
      )}
    </Page>
  );
}

function NotInPlan({ s }: { s: PlanStatus }) {
  const { workspace } = useShell();
  if (!s.companies) return <Empty scene="team" title="Companies isn't open yet" />;
  return (
    <ToolIntro
      scene="team"
      title="See which companies visit"
      lead={isAdmin(workspace.role) ? "It's part of the Analytics + Companies plan." : "It's part of the Analytics + Companies plan. Ask an owner or admin to switch."}
      action={
        isAdmin(workspace.role) ? (
          <Link href="/settings/plan" className={buttonClass()}>
            See plans
          </Link>
        ) : undefined
      }
    />
  );
}

function TurnOn({ s }: { s: PlanStatus }) {
  const { sb, workspace } = useShell();
  const admin = isAdmin(workspace.role);
  return (
    <ToolIntro
      scene="team"
      title="See which companies visit"
      lead={admin ? "When someone visits from a company's network, you see the company, what it read and how close it is to buying." : "Ask an owner or admin to turn it on."}
      action={
        admin ? (
          <Button onClick={() => void setCompanies(sb, workspace.id, { on: true, europe: false }, s)}>
            <Building size={16} />
            Turn on Companies
          </Button>
        ) : undefined
      }
    />
  );
}

/** This month's names are used up. */
function Full({ s }: { s: PlanStatus }) {
  return (
    <p className={`${WIDE} mb-4 rounded-md bg-warning-soft px-4 py-3 wrap-break-word text-ink md:px-5`}>
      You&apos;ve named {fmtNum(s.namedLimit)} companies this month, the most your plan has. New ones show again on the 1st{s.billing ? ", or with a " : "."}
      {s.billing ? (
        <Link href="/settings/plan" className="font-medium text-brand hover:underline">
          bigger plan
        </Link>
      ) : null}
      {s.billing ? "." : null}
    </p>
  );
}

function List({ show, search }: { show: CompanyShow; search: string }) {
  const { sb, workspace } = useShell();
  // The last list stays, dimmed, until the next one is here. `of` says which question it answers.
  const key = `${show}:${search}`;
  const [list, setList] = useState<{ of: string; rows: CompanyRow[] } | null>(null);
  const stale = list !== null && list.of !== key;
  const rows = list && (!stale || list.rows.length) ? list.rows : null;
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState(0);
  const ask = useCallback((offset: number) => loadCompanies(sb, workspace.id, show, search, offset), [sb, workspace.id, show, search]);
  const goesOn = (page: CompanyRow[], have: number) => page.length >= COMPANIES_PAGE && have < COMPANIES_MOST;

  useEffect(() => {
    let live = true;
    ask(0)
      .then((page) => {
        if (!live) return;
        setList({ of: key, rows: page });
        setMore(goesOn(page, page.length));
        setError("");
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, [ask, key, run]);

  async function loadMore() {
    if (!rows || busy || stale) return;
    setBusy(true);
    try {
      const page = await ask(rows.length);
      const have = new Set(rows.map((r) => r.id));
      // Asking something else in the meantime drops this page.
      setList((now) => (now?.of === key ? { of: key, rows: [...rows, ...page.filter((r) => !have.has(r.id))] } : now));
      setMore(goesOn(page, rows.length + page.length));
    } catch {
      notify("Couldn't load more companies.", { label: "Retry", run: () => void loadMore() });
    }
    setBusy(false);
  }

  if (!rows || (stale && error))
    return error ? (
      <div className={`${WIDE} space-y-3`}>
        <ErrorNote message={error} />
        <Button variant="secondary" onClick={() => setRun((n) => n + 1)}>
          <Refresh size={16} />
          Retry
        </Button>
      </div>
    ) : (
      <Loading />
    );
  if (!rows.length) {
    if (search) return <Empty scene="search" title="Nobody matches" />;
    if (show === "watched") return <Empty scene="feed" title="You're not watching anyone yet">Watch a company on its page, and we&apos;ll email you when it comes back.</Empty>;
    if (show === "ready") return <Empty scene="quiet" title="Nobody is ready to buy yet" />;
    return <Empty scene="waiting" title="Waiting for the first company">Many people visit from home, where there&apos;s no company to name, so this can take a while.</Empty>;
  }
  return (
    <div className={`${WIDE} ${stale ? "stale" : ""}`} aria-busy={stale}>
      <ul className="card xl:hidden" aria-label="Companies">
        {rows.map((r) => (
          <li key={r.id} className="border-b border-line last:border-b-0">
            <Link href={`/companies/${r.id}`} className="row-hover block space-y-2 px-4 py-3 md:px-5">
              <Who r={r} />
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-11 text-small text-muted">
                <Badge tone={stageOf(r.score, r.customers).tone}>{stageOf(r.score, r.customers).label}</Badge>
                <span className="num">Score {r.score}</span>
                <span className="num">{fmtAgo(r.last_seen)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="card hidden xl:block">
        <table className={TABLE}>
          <thead>
            <tr>
              <Th>Company</Th>
              <Th className="w-48">Industry</Th>
              <Th className="w-28">Employees</Th>
              <Th className="w-32">Stage</Th>
              <Th className="w-16 text-right">Score</Th>
              <Th className="w-16 text-right">People</Th>
              <Th className="w-16 text-right">Visits</Th>
              <Th className="w-28">Last seen</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="row-hover row-link">
                <Td>
                  <Link href={`/companies/${r.id}`} className="cover block rounded-xs">
                    <Who r={r} />
                  </Link>
                </Td>
                <Td className="wrap-anywhere">{r.industry ?? "—"}</Td>
                <Td className="num">{sizeRange(r.size) ?? "—"}</Td>
                <Td>
                  <Badge tone={stageOf(r.score, r.customers).tone}>{stageOf(r.score, r.customers).label}</Badge>
                </Td>
                <Td className="num text-right font-medium text-ink">{r.score}</Td>
                <Td className="num text-right">{fmtNum(r.people)}</Td>
                <Td className="num text-right">{fmtNum(r.visits)}</Td>
                <Td className="num whitespace-nowrap text-muted">{fmtAgo(r.last_seen)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {more ? (
        <div className="flex justify-center pt-4">
          <Button variant="secondary" onClick={() => void loadMore()} busy={busy}>
            Show more
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function Who({ r }: { r: CompanyRow }) {
  const name = companyName(r);
  return (
    <span className="flex items-center gap-3">
      <Avatar label={name} size={32} square />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2">
          <span className="min-w-0 font-medium wrap-anywhere text-ink">{name}</span>
          {r.watched ? (
            <span className="text-brand" role="img" aria-label="Watching">
              <Bell size={16} />
            </span>
          ) : null}
        </span>
        {r.name ? <span className="block text-small wrap-anywhere text-muted">{r.domain}</span> : null}
      </span>
    </span>
  );
}
