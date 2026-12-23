"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useShell } from "@/components/AppShell";
import { Check, External, Refresh } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { setQuery } from "@/components/revenue";
import { Select } from "@/components/Select";
import { SettingsSection } from "@/components/SettingsSection";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { askPlan, usePlan } from "@/components/usePlan";
import { Badge, Button, CardHead, Empty, ErrorNote, Loading, pickerClass, postJson, Segmented, useLoad, type Tone } from "@/components/ui";
import { fmtDate, fmtMoney, fmtNum } from "@/lib/format";
import { cents, HELLO, monthly, PLAN_NAMES, SIZES, sizeOf, TRIAL_DAYS, type Choice, type Every, type PlanId } from "@/lib/plans";
import { currentPick, daysLeft, planName, type PlanStatus } from "@/lib/planStatus";

// Settings → Plan (docs/plans.md): what the workspace is on, what it used this month, and the plans to move to. Paying,
// changing and canceling happen on Stripe's pages.

const EVERY: { value: Every; label: string }[] = [
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly, 20% off" },
];

export function PlanSettings() {
  const { workspace } = useShell();
  const { reload: reloadShell } = usePlan();
  const changed = useSearchParams().get("changed") !== null;
  // Straight from Stripe, so someone coming back from paying sees their new plan.
  const load = useLoad(() => askPlan(workspace.id, true), workspace.id, `plan-page:${workspace.id}`);
  const s = load.data;
  useEffect(() => {
    if (!s || !changed) return;
    setQuery("changed", null);
    reloadShell();
    notify("Your plan is up to date");
  }, [s, changed, reloadShell]);
  if (!s)
    return load.error ? (
      <div className="space-y-3">
        <ErrorNote message={load.error} />
        <Button variant="secondary" onClick={load.reload}>
          <Refresh size={16} />
          Retry
        </Button>
      </div>
    ) : (
      <Loading />
    );
  if (!s.billing) return <Empty compact scene="won" title="Everything is included for now" />;
  return (
    <>
      <Current s={s} />
      <Choose key={`${s.plan}:${s.eventsLimit}:${s.every}`} s={s} />
    </>
  );
}

function badgeOf(s: PlanStatus): { label: string; tone: Tone } {
  if (s.state === "ended") return { label: "Ended", tone: "red" };
  if (s.status === "past_due") return { label: "Payment failed", tone: "red" };
  if (s.state === "paid" && s.endsAt) return { label: `Ends ${fmtDate(s.endsAt)}`, tone: "amber" };
  if (s.state === "trial" || s.status === "trialing") {
    const n = daysLeft((s.status === "trialing" ? s.periodEnd : s.trialEndsAt) ?? "");
    return { label: n === 1 ? "Trial, last day" : `Trial, ${n} days left`, tone: "brand" };
  }
  return { label: "Active", tone: "green" };
}

/** The page on Stripe to go to, asked for when it's clicked. */
function useStripe() {
  const { workspace } = useShell();
  const [busy, setBusy] = useState("");
  // Back from Stripe with the browser's button: the page is the one that was left, so its button works again.
  useEffect(() => {
    const back = (e: PageTransitionEvent) => e.persisted && setBusy("");
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);
  async function go(name: string, path: string, body: object = {}) {
    setBusy(name);
    try {
      const { url } = await postJson<{ url: string }>(path, { workspace_id: workspace.id, ...body }, { timeoutMs: 45_000 });
      window.location.assign(url);
    } catch (e) {
      setBusy("");
      notify(e instanceof Error ? e.message : "Couldn't open Stripe.", { label: "Retry", run: () => void go(name, path, body) });
    }
  }
  return { busy, go };
}

function Current({ s }: { s: PlanStatus }) {
  const { workspace } = useShell();
  const { busy, go } = useStripe();
  const pick = currentPick(s);
  const badge = badgeOf(s);
  const paid = s.status === "active" ? s.periodEnd : null;
  return (
    <SettingsSection
      title="Your plan"
      action={
        s.manage && isAdmin(workspace.role) ? (
          <Button variant="secondary" disabled={!!busy} onClick={() => void go("manage", "/api/billing/manage")}>
            {busy ? <Loader size={4} /> : <External size={16} />}
            Manage billing
          </Button>
        ) : undefined
      }
    >
      <div className="card">
        <CardHead title={<span className="font-medium">{planName(s)}</span>}>
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </CardHead>
        <dl className="space-y-5 px-4 py-5 md:px-5">
          {pick ? (
            <div className="flex flex-wrap justify-between gap-x-4">
              <dt>{pick.every === "year" ? "Yearly" : "Monthly"} price</dt>
              <dd className="num">
                {fmtMoney(cents(pick) / 100)}
                {paid && !s.endsAt ? <span className="text-muted">, next payment {fmtDate(paid)}</span> : null}
              </dd>
            </div>
          ) : null}
          <Used label="Events this month" n={s.events} of={s.eventsLimit} />
          {s.companies && s.names ? <Used label="Companies named this month" n={s.named} of={s.namedLimit} /> : null}
        </dl>
      </div>
    </SettingsSection>
  );
}

function Used({ label, n, of }: { label: string; n: number; of: number | null }) {
  const over = of !== null && n > of;
  return (
    <div>
      <div className="flex flex-wrap justify-between gap-x-4">
        <dt>{label}</dt>
        <dd className="num">
          {fmtNum(n)}
          {of === null ? null : <span className="text-muted"> of {fmtNum(of)}</span>}
        </dd>
      </div>
      {of ? (
        <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-xs bg-line">
          <div className={`h-full rounded-xs ${over ? "bg-warning" : "bg-brand"}`} style={{ width: `${Math.min(100, (n / of) * 100)}%` }} />
        </div>
      ) : null}
      {over ? <p className="mt-2 text-small text-muted">We&apos;re still counting everything. Move to a bigger size when you&apos;re ready.</p> : null}
    </div>
  );
}

function Choose({ s }: { s: PlanStatus }) {
  const { workspace } = useShell();
  const { busy, go } = useStripe();
  const now = currentPick(s);
  const [every, setEvery] = useState<Every>(now?.every ?? "month");
  // The size they have, or the smallest one that holds this month.
  const [events, setEvents] = useState(now?.events ?? (SIZES.find((x) => x.events >= s.events) ?? SIZES.at(-1)!).events);
  const size = sizeOf(events)!;
  if (!isAdmin(workspace.role))
    return (
      <SettingsSection title="Change plan">
        <p className="text-muted">Only owners and admins can change the plan.</p>
      </SettingsSection>
    );
  const plans: PlanId[] = s.companies ? ["analytics", "companies"] : ["analytics"];
  const fresh = !s.manage && s.state === "trial";
  return (
    <SettingsSection title={now ? "Change plan" : "Pick a plan"} sub={fresh ? `You pay nothing until your ${TRIAL_DAYS} days are over` : undefined}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Select ariaLabel="Events a month" value={events} options={SIZES.map((x) => ({ value: x.events, label: `${fmtNum(x.events)} events a month` }))} onChange={setEvents} className={`${pickerClass} max-sm:w-full`} />
        <Segmented label="Pay" value={every} options={EVERY} onChange={setEvery} />
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {plans.map((plan) => {
          const pick: Choice = { plan, events, every };
          const same = now?.plan === plan && now.events === events && now.every === every;
          const name = `${plan}:${events}:${every}`;
          return (
            <li key={plan} className="card flex flex-col px-4 py-5 md:px-5">
              <h3 className="text-lead">{PLAN_NAMES[plan]}</h3>
              <p className="mt-2">
                <span className="num text-big text-ink">{fmtMoney(monthly(pick))}</span> <span className="text-muted">a month</span>
              </p>
              <p className="num text-small text-muted">{every === "year" ? `${fmtMoney(cents(pick) / 100)} once a year` : "Paid every month"}</p>
              <ul className="mt-4 mb-6 space-y-2">
                {(plan === "analytics" ? [`${fmtNum(events)} events`, "Visitors, channels and new MRR", "Your whole team"] : ["Everything in Analytics", `${fmtNum(size.named)} companies named`, "Lead scores and alerts"]).map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <Check size={16} className="mt-1 shrink-0 text-brand" />
                    <span className="min-w-0 wrap-break-word">{t}</span>
                  </li>
                ))}
              </ul>
              <Button className="mt-auto w-full" variant={same ? "secondary" : "primary"} disabled={same || !!busy} onClick={() => void go(name, "/api/billing/choose", pick)}>
                {busy === name ? <Loader size={4} className="text-white" /> : null}
                {same ? "Your plan" : now ? "Switch to this" : fresh ? "Start with this" : "Choose this"}
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-muted">
        More than {fmtNum(SIZES.at(-1)!.events)} events a month? Write to{" "}
        <a href={`mailto:${HELLO}`} className="font-medium text-brand hover:underline">
          {HELLO}
        </a>
      </p>
    </SettingsSection>
  );
}
