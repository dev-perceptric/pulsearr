"use client";

import Link from "next/link";
import { fmtNum } from "@/lib/format";
import { daysLeft, onFree, type PlanStatus } from "@/lib/planStatus";
import { useShell } from "./AppShell";
import { CreditCard } from "./Icons";
import { isAdmin } from "./shellState";
import { ToolIntro } from "./ToolIntro";
import { buttonClass, CONTROL, Page } from "./ui";
import { usePlan } from "./usePlan";

/** What a screen shows once the free events, the trial or the plan are over. Settings stay open, and visits are still counted. */
export function PlanEnded({ plan, title }: { plan: PlanStatus; title: string }) {
  const { workspace } = useShell();
  const admin = isAdmin(workspace.role);
  return (
    <Page title={title}>
      <ToolIntro
        scene="bye"
        title={plan.status ? "Your plan has ended" : onFree(plan) ? `You've used your ${fmtNum(plan.freeEvents)} free events` : "Your free trial has ended"}
        lead={admin ? "Your data is safe, and we're still counting visits. Pick a plan to see it all again." : "Your data is safe, and we're still counting visits. Ask an owner or admin to pick a plan."}
        action={
          admin ? (
            <Link href="/settings/plan" className={buttonClass()}>
              <CreditCard size={16} />
              Pick a plan
            </Link>
          ) : undefined
        }
      />
    </Page>
  );
}

/** The days left of a trial, or the events left of the free plan, above the workspace in the sidebar. */
export function PlanLeft({ onPick }: { onPick: () => void }) {
  const { status } = usePlan();
  if (status?.state !== "free" && status?.state !== "trial") return null;
  const days = daysLeft(status.trialEndsAt ?? "");
  const events = Math.max(0, status.freeEvents - status.freeUsed);
  const left = status.state === "free" ? `${fmtNum(events)} ${events === 1 ? "event" : "events"} left` : days === 1 ? "Trial: last day" : `Trial: ${days} days left`;
  return (
    <Link href="/settings/plan" onClick={onPick} className={`flex items-center gap-2 rounded-md bg-brand-soft px-3 py-1 font-medium text-brand ${CONTROL}`}>
      <CreditCard size={16} />
      <span className="num">{left}</span>
    </Link>
  );
}
