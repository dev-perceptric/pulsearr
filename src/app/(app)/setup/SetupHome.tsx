"use client";

import { Link, useRouter } from "@/components/AppLink";
import { Check, ChevronRight, Warning } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { Setup, useSetup } from "@/components/Setup";
import { nextItem, type SetupItem } from "@/components/setupState";
import { Button, ErrorNote } from "@/components/ui";
import { fmtNum } from "@/lib/format";

// Everything there is to set up, with where each stands. Any row opens its own setup, now or again later.

export function SetupHome() {
  const router = useRouter();
  const { items, error, reload } = useSetup();
  const next = items ? nextItem(items) : null;
  const left = items?.filter((i) => i.state !== "done").length ?? 0;
  return (
    <Setup
      home
      title={items && !left ? "You’re all set up" : "Set up PulseARR"}
      lead={items ? (left ? `${fmtNum(items.length - left)} of ${fmtNum(items.length)} done` : undefined) : undefined}
      scene={items && !left ? "won" : "hello"}
      next={next ? { label: next.label, run: () => router.push(next.href) } : items ? { label: "Open Overview", run: () => router.push("/overview") } : undefined}
    >
      {items ? (
        <ol className="card">
          {items.map((i, n) => (
            <Row key={i.id} i={i} n={n + 1} />
          ))}
        </ol>
      ) : error ? (
        <div className="space-y-3">
          <ErrorNote message={error} />
          <Button type="button" variant="secondary" onClick={reload}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="card divide-y divide-line" role="status" aria-label="Loading">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex min-h-16 items-center gap-3 px-4">
              <span className="bone size-7" />
              <span className="bone h-3 w-40" />
            </div>
          ))}
        </div>
      )}
    </Setup>
  );
}

const SAID = { done: "Done", busy: "In progress", todo: "To do", error: "Needs a look", locked: "Later" } as const;

function Row({ i, n }: { i: SetupItem; n: number }) {
  const body = (
    <>
      <span className={`flex size-7 shrink-0 items-center justify-center rounded-md text-[14px] font-medium tabular-nums ${i.state === "done" ? "bg-brand text-white" : i.state === "error" ? "bg-danger-soft text-danger" : i.state === "locked" ? "bg-hover text-muted" : "bg-brand-soft text-brand"}`}>
        {i.state === "done" ? <Check size={16} /> : i.state === "busy" ? <Loader size={4} /> : i.state === "error" ? <Warning size={15} /> : <span aria-hidden="true">{n}</span>}
        <span className="sr-only">{SAID[i.state]}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] leading-5 font-medium ${i.state === "locked" ? "text-muted" : "text-ink"}`}>{i.label}</span>
        <span className="num block text-[14px] leading-5 wrap-anywhere text-muted">{i.text}</span>
      </span>
    </>
  );
  const row = "flex min-h-16 items-center gap-3 px-4 py-2.5";
  return (
    <li className="border-b border-line last:border-b-0">
      {i.state === "locked" ? (
        <div className={row}>{body}</div>
      ) : (
        <Link href={i.href} className={`${row} transition-colors duration-[var(--dur-hover)] hover:bg-paper`}>
          {body}
          <ChevronRight size={16} className="shrink-0 text-muted" />
        </Link>
      )}
    </li>
  );
}
