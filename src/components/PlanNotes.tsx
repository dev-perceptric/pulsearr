"use client";

import Link from "next/link";
import { daysLeft, type PlanStatus } from "@/lib/planStatus";
import { useShell } from "./AppShell";
import { CreditCard } from "./Icons";
import { isAdmin } from "./shellState";
import { ToolIntro } from "./ToolIntro";
import { buttonClass, CONTROL, Page } from "./ui";
import { usePlan } from "./usePlan";

/** What a screen shows once the trial or the plan is over. Settings stay open, and visits are still counted. */
export function PlanEnded({ plan, title }: { plan: PlanStatus; title: string }) {
  const { workspace } = useShell();
  const admin = isAdmin(workspace.role);
  return (
    <Page title={title}>
      <ToolIntro
        scene="bye"
        title={plan.status ? "Your plan has ended" : "Your free trial has ended"}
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

/** The days left of a trial, above the workspace in the sidebar. */
export function TrialLeft({ onPick }: { onPick: () => void }) {
  const { status } = usePlan();
  if (status?.state !== "trial" || !status.trialEndsAt) return null;
  const n = daysLeft(status.trialEndsAt);
  return (
    <Link href="/settings/plan" onClick={onPick} className={`flex items-center gap-2 rounded-md bg-brand-soft px-3 py-1 font-medium text-brand ${CONTROL}`}>
      <CreditCard size={16} />
      {n === 1 ? "Trial: last day" : `Trial: ${n} days left`}
    </Link>
  );
}
