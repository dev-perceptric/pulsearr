"use client";

import { useEffect } from "react";
import { Link } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { Critter } from "@/components/Critter";
import { aliasOf } from "@/components/critters";
import { wholeMoney } from "@/components/overviewState";
import { useSources } from "@/components/revenue";
import { Avatar, CardHead, useHeld, useLoad, WIDE } from "@/components/ui";
import { loadOnNow } from "@/components/visitors";
import { isAnonymous, visitorName } from "@/components/visitorState";
import { fmtNum } from "@/lib/format";

const EVERY_MS = 20_000;

/** Who did something on the website in the last 5 minutes, paying customers first. It keeps itself up to date while the
 *  tab shows, and isn't there while nobody is. */
export function OnNow({ site }: { site: string | null }) {
  const { sb, workspace } = useShell();
  const currency = useSources(sb, workspace.id).data?.currency ?? "usd";
  const key = `now:${workspace.id}:${site ?? ""}`;
  const { data, reload } = useLoad(() => loadOnNow(sb, workspace.id, site), key, key);
  useEffect(() => {
    const t = setInterval(() => !document.hidden && reload(), EVERY_MS);
    return () => clearInterval(t);
  }, [reload]);
  const [now] = useHeld(data, key);
  if (!now?.total) return null;
  return (
    <section className={`${WIDE} card mb-6`} aria-labelledby="now-title">
      <CardHead id="now-title" title={`On your website now: ${fmtNum(now.total)}`}>
        {now.paying ? <p className="num text-muted">{fmtNum(now.paying)} paying</p> : null}
      </CardHead>
      <ul className="grid md:grid-cols-2 xl:grid-cols-3">
        {now.rows.map((r) => (
          <li key={r.id}>
            <Link href={`/visitors/${r.id}`} className="row-hover flex min-h-12 items-center gap-3 px-4 py-2 md:px-5">
              {isAnonymous(r) ? <Critter who={aliasOf(r.id)} /> : <Avatar label={visitorName(r)} size={32} />}
              <span className="min-w-0 flex-1">
                <span className={`block font-medium wrap-anywhere ${isAnonymous(r) ? "text-muted" : "text-ink"}`}>{visitorName(r)}</span>
                {r.path ? <span className="block text-small wrap-anywhere text-muted">{r.path}</span> : null}
              </span>
              {r.mrr ? <span className="num font-semibold text-ink">{wholeMoney(r.mrr, currency)}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
