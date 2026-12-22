"use client";

import { Link, useRouter } from "@/components/AppLink";
import { Check, ChevronRight, Lock, Refresh, Warning } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { SetupIcon } from "@/components/Marks";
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
          {items.map((i) => (
            <Row key={i.id} i={i} />
          ))}
        </ol>
      ) : error ? (
        <div className="space-y-3">
          <ErrorNote message={error} />
          <Button type="button" variant="secondary" onClick={reload}>
            <Refresh size={16} />
            Retry
          </Button>
        </div>
      ) : (
        <div className="card divide-y divide-line" role="status" aria-label="Loading">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex min-h-16 items-center gap-3 px-4">
              <span className="bone size-9" />
              <span className="bone h-3 w-40" />
            </div>
          ))}
        </div>
      )}
    </Setup>
  );
}

const SAID = { done: "Done", busy: "In progress", todo: "To do", error: "Needs a look", locked: "Later" } as const;

function Row({ i }: { i: SetupItem }) {
  const body = (
    <>
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-md ${i.state === "error" ? "bg-danger-soft text-danger" : i.state === "locked" ? "bg-hover text-muted" : "bg-brand-soft text-brand"}`}>
        <SetupIcon id={i.id} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] leading-5 font-medium ${i.state === "locked" ? "text-muted" : "text-ink"}`}>{i.label}</span>
        <span className="num block text-[14px] leading-5 wrap-anywhere text-muted">{i.text}</span>
      </span>
      <span className="flex size-6 shrink-0 items-center justify-center text-muted">
        {i.state === "done" ? (
          <span className="tile-round flex size-5 items-center justify-center bg-brand text-white">
            <Check size={12} />
          </span>
        ) : i.state === "busy" ? (
          <Loader size={4} className="text-brand" />
        ) : i.state === "error" ? (
          <Warning size={18} className="text-danger" />
        ) : i.state === "locked" ? (
          <Lock size={16} />
        ) : (
          <ChevronRight size={18} />
        )}
        <span className="sr-only">{SAID[i.state]}</span>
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
        </Link>
      )}
    </li>
  );
}
