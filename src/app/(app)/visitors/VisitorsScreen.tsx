"use client";

import { Link } from "@/components/AppLink";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useShell } from "@/components/AppShell";
import { Refresh, UserCheck, X } from "@/components/Icons";
import { SourceIcon } from "@/components/Marks";
import { wholeMoney } from "@/components/overviewState";
import { setQuery, useSources } from "@/components/revenue";
import { isAdmin } from "@/components/shellState";
import { useSiteIntro } from "@/components/SiteIntro";
import { useSitePick } from "@/components/SitePicker";
import { notify } from "@/components/Undo";
import { Avatar, Badge, Button, buttonClass, Email, Empty, ErrorNote, Loading, Page, Search, Segmented, TABLE, Td, Th, WIDE } from "@/components/ui";
import { Critter } from "@/components/Critter";
import { aliasOf } from "@/components/critters";
import { customerTag, isAnonymous, SHOWS, visitorName, type Show, type VisitorRow } from "@/components/visitorState";
import { loadVisitors, useSites, VISITORS_PAGE } from "@/components/visitors";
import { loadVisitorCompanies } from "@/components/companies";
import { usePlan } from "@/components/usePlan";
import { hasCompanies } from "@/lib/planStatus";
import { fmtAgo, fmtDate, fmtNum } from "@/lib/format";
import { OnNow } from "./OnNow";

// Everyone who came to the team's website (docs/m7-visitors.md): one row per person, all their browsers together, and
// one per browser nobody has named yet, latest first. ?source= keeps one first source, as the Overview links to it.

export function VisitorsScreen() {
  const { sb, workspace } = useShell();
  const sites = useSites(sb, workspace.id);
  const intro = useSiteIntro(sites, "people", "See who visits, and who pays");
  const [site, picker] = useSitePick(sites);
  const query = useSearchParams();
  const [source, setSource] = useState(() => query.get("source") || null);
  const [show, setShow] = useState<Show>("all");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearch(typed.trim()), 250);
    return () => clearTimeout(t);
  }, [typed]);
  return (
    <Page
      title="Visitors"
      actions={intro ? undefined : picker}
      toolbar={
        intro ? undefined : (
          <>
            <Segmented label="Show" value={show} options={SHOWS} onChange={setShow} />
            {source ? (
              <button
                type="button"
                className={buttonClass("soft")}
                aria-label={`First source ${source}: show every source`}
                onClick={() => {
                  setSource(null);
                  setQuery("source", null);
                }}
              >
                <SourceIcon label={source} size={16} />
                <span className="min-w-0 wrap-anywhere">First source: {source}</span>
                <X size={16} />
              </button>
            ) : null}
            <div className="max-lg:w-full lg:ml-auto">
              <Search value={typed} onChange={setTyped} placeholder="Name, email or user ID" />
            </div>
          </>
        )
      }
    >
      {intro ?? (
        <>
          <OnNow key={`now:${workspace.id}`} site={site} />
          <List key={workspace.id} show={show} search={search} source={source} site={site} />
        </>
      )}
    </Page>
  );
}

/** Why the list is empty, and what would fill it. */
function Nobody({ show, filtered, site }: { show: Show; filtered: boolean; site: string | null }) {
  const { sb, workspace } = useShell();
  const sites = useSites(sb, workspace.id).data ?? [];
  const on = sites.find((s) => s.id === site) ?? sites[0];
  if (filtered) return <Empty scene="search" title="Nobody matches" />;
  if (show === "all") return <Empty scene="waiting" title="No visitors yet" />;
  return (
    <Empty
      scene="people"
      title={show === "identified" ? "Nobody identified yet" : "No customers matched yet"}
      action={
        isAdmin(workspace.role) && on ? (
          <Link href={`/setup/website?step=people&site=${on.id}`} className={buttonClass()}>
            <UserCheck size={16} />
            {show === "identified" ? "Identify people" : "Match customers"}
          </Link>
        ) : undefined
      }
    >
      {show === "identified" ? "Your website says who someone is when they sign up." : "Visitors match when they pay with Stripe Checkout, or with the same email."}
    </Empty>
  );
}

function List({ show, search, source, site }: { show: Show; search: string; source: string | null; site: string | null }) {
  const { sb, workspace } = useShell();
  const currency = (useSources(sb, workspace.id).data?.currency ?? "usd").toUpperCase();
  // The last list stays, dimmed, until the next one is here. `of` says which question it answers.
  const key = `${show}:${search}:${source}:${site}`;
  const [list, setList] = useState<{ of: string; rows: VisitorRow[] } | null>(null);
  const stale = list !== null && list.of !== key;
  const rows = list && (!stale || list.rows.length) ? list.rows : null;
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState(0);
  const ask = useCallback((after?: VisitorRow) => loadVisitors(sb, workspace.id, show, search, after, { source, site }), [sb, workspace.id, show, search, source, site]);

  useEffect(() => {
    let live = true;
    ask()
      .then((page) => {
        if (!live) return;
        setList({ of: key, rows: page });
        setMore(page.length >= VISITORS_PAGE);
        setError("");
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, [ask, key, run]);

  // The companies come after the list, so it never waits for them.
  const plan = usePlan().status;
  const named = hasCompanies(plan) && plan!.on;
  const [companies, setCompanies] = useState<ReadonlyMap<string, string>>(new Map());
  useEffect(() => {
    if (!named || !rows?.length) return;
    let live = true;
    const ids = rows.slice(-VISITORS_PAGE).map((r) => r.id);
    loadVisitorCompanies(sb, workspace.id, ids)
      .then((m) => live && setCompanies((had) => new Map([...had, ...m])))
      .catch((e: unknown) => console.warn("companies:", e instanceof Error ? e.message : e));
    return () => {
      live = false;
    };
  }, [named, rows, sb, workspace.id]);

  async function loadMore() {
    if (!rows?.length || busy || stale) return;
    setBusy(true);
    try {
      const page = await ask(rows.at(-1));
      const have = new Set(rows.map((r) => r.id));
      // Asking something else in the meantime drops this page.
      setList((now) => (now?.of === key ? { of: key, rows: [...rows, ...page.filter((r) => !have.has(r.id))] } : now));
      setMore(page.length >= VISITORS_PAGE);
    } catch {
      notify("Couldn't load more visitors.", { label: "Retry", run: () => void loadMore() });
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
  if (!rows.length) return <Nobody show={show} filtered={Boolean(search || source)} site={site} />;

  const money = (n: number) => wholeMoney(n, currency);
  return (
    <div className={`${WIDE} ${stale ? "stale" : ""}`} aria-busy={stale}>
      <ul className="card xl:hidden" aria-label="Visitors">
        {rows.map((r) => (
          <li key={r.id} className="border-b border-line last:border-b-0">
            <Link href={`/visitors/${r.id}`} className="row-hover block space-y-1 px-4 py-3 md:px-5">
              <Who r={r} company={companies.get(r.id)} />
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-11 text-small text-muted">
                <span className="flex min-w-0 items-center gap-2">
                  <SourceIcon label={r.source} size={16} />
                  <span className="min-w-0 wrap-anywhere">{r.source}</span>
                </span>
                <span className="num">{fmtAgo(r.last_seen)}</span>
                {r.customers ? <span className="num ml-auto text-body text-ink">{money(r.mrr)}</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="card hidden xl:block">
        <table className={TABLE}>
          <thead>
            <tr>
              <Th>Visitor</Th>
              <Th className="w-36">First source</Th>
              <Th className="w-48">First page</Th>
              <Th className="w-28">First seen</Th>
              <Th className="w-28">Last seen</Th>
              <Th className="w-16 text-right">Visits</Th>
              <Th className="w-16 text-right">Pages</Th>
              <Th className="w-20 text-right">MRR</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="row-hover row-link">
                <Td>
                  <Link href={`/visitors/${r.id}`} className="cover block rounded-xs">
                    <Who r={r} company={companies.get(r.id)} />
                  </Link>
                </Td>
                <Td>
                  <span className="flex items-center gap-2">
                    <SourceIcon label={r.source} />
                    <span className="min-w-0">
                      <span className="block wrap-anywhere text-ink">{r.source}</span>
                      {r.channel !== r.source ? <span className="block text-small text-muted">{r.channel}</span> : null}
                    </span>
                  </span>
                </Td>
                <Td className="wrap-anywhere text-muted">{r.landing}</Td>
                <Td className="num whitespace-nowrap text-muted">{fmtDate(r.first_seen)}</Td>
                <Td className="num whitespace-nowrap text-muted">{fmtAgo(r.last_seen)}</Td>
                <Td className="num text-right">{fmtNum(r.sessions)}</Td>
                <Td className="num text-right">{fmtNum(r.pageviews)}</Td>
                <Td className="num text-right">{r.customers ? money(r.mrr) : "—"}</Td>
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

function Who({ r, company }: { r: VisitorRow; company?: string }) {
  const name = visitorName(r);
  const tag = customerTag(r.customers ? [r] : []);
  return (
    <span className="flex items-center gap-3">
      {isAnonymous(r) ? <Critter who={aliasOf(r.id)} /> : <Avatar label={name} size={32} />}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className={`min-w-0 font-medium wrap-anywhere ${isAnonymous(r) ? "text-muted" : "text-ink"}`}>{name}</span>
          {tag ? <Badge tone={tag.tone}>{tag.label}</Badge> : null}
        </span>
        {r.email && r.email !== name ? <span className="block text-small wrap-anywhere text-muted"><Email>{r.email}</Email></span> : null}
        {company ? <span className="block text-small wrap-anywhere text-muted">{company}</span> : null}
      </span>
    </span>
  );
}
