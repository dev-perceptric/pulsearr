"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { rangeFor, today } from "@/lib/ranges";
import { retryResult } from "@/lib/retry";
import { Link, useRouter } from "./AppLink";
import { useShell } from "./AppShell";
import { ArrowLeft } from "./Icons";
import { Loader } from "./Loader";
import { Scene, type SceneKind } from "./Otto";
import { useSources } from "./revenue";
import { nextItem, setupItems, type SetupId, type SetupItem } from "./setupState";
import { isAdmin, parseTeam } from "./shellState";
import { Button, buttonClass, Empty, useLoad } from "./ui";
import { loadOverview, useSites } from "./visitors";

// The frame every setup step stands in (docs/brand.md, "Setup"): the step on the left with its one question and its
// buttons, and Otto doing it on the right (above it on a phone). The step is in the address, so back, a reload and a
// shared link all land where they should.

export type SetupProps = {
  title: string;
  lead?: React.ReactNode;
  /** Which step this is, from 1, and how many there are. Left out on the last page. */
  step?: number;
  of?: number;
  /** The list of setups itself, which has nothing above it. */
  home?: boolean;
  scene: SceneKind;
  /** How far along the scene is, 0 to 1. */
  level?: number | null;
  done?: boolean;
  /** Longer than a screen: Otto stays at the top and follows along. */
  tall?: boolean;
  onBack?: () => void;
  /** The main button; Enter presses it too. */
  next?: { label: string; run: () => void; busy?: boolean; disabled?: boolean; /** Another button on the page comes first. */ quiet?: boolean };
  /** Buttons beside it. */
  more?: React.ReactNode;
  children?: React.ReactNode;
};

export function Setup({ title, lead, step, of, home = false, scene, level = null, done = false, tall = false, onBack, next, more, children }: SetupProps) {
  const head = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  // A new step reads its title to a screen reader. The first one leaves focus where the page put it.
  useEffect(() => {
    if (!first.current) head.current?.focus({ preventScroll: true });
    first.current = false;
  }, [title]);
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid min-h-full w-full max-w-[1080px] content-start items-center gap-x-12 px-5 pt-4 pb-10 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:content-center lg:py-10">
        <div className={`flex justify-center lg:order-2 ${tall ? "lg:sticky lg:top-10 lg:self-start" : ""}`}>
          <Scene key={scene} kind={scene} level={level} done={done} className="rise w-[220px] sm:w-[260px] lg:w-[420px]" />
        </div>
        <form
          className="mx-auto w-full max-w-[520px] lg:mx-0"
          onSubmit={(e) => {
            e.preventDefault();
            if (next && !next.busy && !next.disabled) next.run();
          }}
        >
          <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1 text-body text-muted">
            {home ? null : (
              <Link href="/setup" className="flex items-center gap-2 rounded-xs font-medium hover:text-ink">
                <ArrowLeft size={16} />
                Setup
              </Link>
            )}
            {step && of && of > 1 ? (
              <>
                <span className="ml-auto flex w-28 gap-1" aria-hidden="true">
                  {Array.from({ length: of }, (_, i) => (
                    <span key={i} className={`h-1 flex-1 rounded-xs transition-colors duration-[var(--dur-panel)] ${i < step ? "bg-brand" : "bg-line"}`} />
                  ))}
                </span>
                <span className="num">
                  Step {step} of {of}
                </span>
              </>
            ) : null}
          </div>
          <div key={title} className="rise">
            <h1 ref={head} tabIndex={-1} className="mt-3 text-big wrap-break-word outline-none">
              {title}
            </h1>
            {lead ? <div className="mt-2 text-lead wrap-break-word text-muted">{lead}</div> : null}
            {children ? <div className="mt-6">{children}</div> : null}
          </div>
          {next || more || onBack ? (
            <div className="mt-8 flex flex-wrap items-center gap-2">
              {next ? (
                <Button type="submit" variant={next.quiet ? "secondary" : "primary"} disabled={next.disabled || next.busy} aria-busy={next.busy}>
                  {next.busy ? <Loader size={4} className="text-white" /> : null}
                  {next.label}
                </Button>
              ) : null}
              {more}
              {onBack ? (
                <Button type="button" variant="secondary" onClick={onBack}>
                  Back
                </Button>
              ) : null}
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}

/** The step in the address and a way to the next one, which the browser's back button undoes. */
export function useStep(path: string): [URLSearchParams, (step: string, more?: Record<string, string>) => void] {
  const query = useSearchParams();
  const go = useCallback((step: string, more: Record<string, string> = {}) => window.history.pushState(null, "", `${path}?${new URLSearchParams({ step, ...more })}`), [path]);
  return [query, go];
}

/** Only owners and admins set things up. Everyone else reads who to ask. */
export function SetupGate({ children }: { children: React.ReactNode }) {
  const { workspace } = useShell();
  if (isAdmin(workspace.role)) return children;
  return (
    <div className="h-full overflow-y-auto">
      <Empty scene="quiet" title="Only owners and admins can set this up">
        Ask one of them to open this page.
      </Empty>
    </div>
  );
}

/** The goal and what the last 30 days brought. */
export function useGoal() {
  const { sb, workspace } = useShell();
  return useLoad(async () => (await loadOverview(sb, workspace.id, rangeFor("30d", today()), "day"))?.goal ?? { target: null, new_mrr: 0 }, `goal:${workspace.id}`, `goal:${workspace.id}`);
}

export function useTeam() {
  const { sb, workspace } = useShell();
  return useLoad(
    async () => {
      const r = await retryResult(() => sb.rpc("team", { p_ws: workspace.id }));
      if (r.error) throw r.error;
      return parseTeam(r.data);
    },
    workspace.id,
    `team:${workspace.id}`,
  );
}

/** Everything there is to set up, from what's really there. Null while it loads. */
export function useSetup(): { items: SetupItem[] | null; error: string; reload: () => void } {
  const { sb, workspace } = useShell();
  const src = useSources(sb, workspace.id);
  const sites = useSites(sb, workspace.id);
  const goal = useGoal();
  const team = useTeam();
  const items =
    src.data && sites.data && goal.data && team.data
      ? setupItems({ name: workspace.name, sources: src.data.sources, sites: sites.data, goal: goal.data.target, currency: src.data.currency, members: team.data.members.length, invites: team.data.invites.length })
      : null;
  return {
    items,
    error: items ? "" : src.error || sites.error || goal.error || team.error,
    reload: () => [src, sites, goal, team].forEach((l) => l.reload()),
  };
}

/** The last page of a setup: Otto cheers, and the next thing to do is one press away. */
export function SetupDone({ id, title, lead, scene, open = { label: "Open Overview", href: "/overview" }, children }: { id: SetupId; title: string; lead?: React.ReactNode; scene: SceneKind; open?: { label: string; href: string }; children?: React.ReactNode }) {
  const router = useRouter();
  const { items } = useSetup();
  const next = items ? nextItem(items, id) : null;
  return (
    <Setup
      title={title}
      lead={lead}
      scene={scene}
      done
      next={next ? { label: next.label, run: () => router.push(next.href) } : { label: open.label, run: () => router.push(open.href) }}
      more={
        next ? (
          <Link href={open.href} className={buttonClass("secondary")}>
            {open.label}
          </Link>
        ) : undefined
      }
    >
      {children}
    </Setup>
  );
}
