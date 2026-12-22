"use client";

import { useState } from "react";
import { useRouter } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { Refresh, TrendingUp } from "@/components/Icons";
import { wholeMoney } from "@/components/overviewState";
import { useSources } from "@/components/revenue";
import { rpcWrite } from "@/components/rpcWrite";
import { Setup, SetupDone, useGoal, useStep } from "@/components/Setup";
import { goalHeight, goalOver, plainAmount, suggestGoals } from "@/components/setupState";
import { dashboardState } from "@/components/sourceState";
import { notify } from "@/components/Undo";
import { announceChange, Button, ErrorNote, Field, Input, Loading } from "@/components/ui";
import { fmtChange, parseMoney } from "@/lib/format";

// Set a goal: new MRR to reach in any 30 days. Three suggestions come from what the last 30 days really brought.

export function GoalSetup() {
  const { sb, workspace } = useShell();
  const router = useRouter();
  const [query, go] = useStep("/setup/goal");
  const src = useSources(sb, workspace.id);
  const goal = useGoal();
  const error = src.error || goal.error;
  if (!src.data || !goal.data)
    return error ? (
      <Setup title="Set a goal" scene="goal">
        <div className="space-y-3">
          <ErrorNote message={error} />
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              src.reload();
              goal.reload();
            }}
          >
            <Refresh size={16} />
            Retry
          </Button>
        </div>
      </Setup>
    ) : (
      <Loading />
    );
  if (dashboardState(src.data.sources) === "none") return <Setup title="Connect Stripe first" lead="A goal is new MRR, and that comes from Stripe." scene="goal" level={0} next={{ label: "Connect Stripe", run: () => router.push("/setup/stripe") }} />;
  const { currency } = src.data;
  if (query.get("step") === "done" && goal.data.target)
    return <SetupDone id="goal" title={`${wholeMoney(goal.data.target, currency)} it is`} lead={`New MRR in the last 30 days: ${wholeMoney(goal.data.new_mrr, currency)}. Overview shows how far you are.`} scene="goal" />;
  return <Pick key={goal.data.target ?? 0} goal={goal.data} currency={currency} onSaved={() => go("done")} />;
}

function Pick({ goal, currency, onSaved }: { goal: { target: number | null; new_mrr: number }; currency: string; onSaved: () => void }) {
  const { sb, workspace } = useShell();
  const code = currency.toUpperCase();
  const options = suggestGoals(goal.new_mrr, code);
  const [text, setText] = useState(plainAmount(goal.target ?? options[1]!, code));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const amount = parseMoney(text, code);

  async function save() {
    if (!amount) return setError("Use a number above zero, like 6000.");
    setBusy(true);
    const r = await rpcWrite(sb, "set_goal", { p_ws: workspace.id, p_amount: amount });
    setBusy(false);
    if (!r.ok) return r.hiccup ? notify("Couldn't save the goal.", { label: "Retry", run: () => void save() }) : setError(r.message);
    announceChange();
    onSaved();
  }
  return (
    <Setup title="Set a goal" lead={goal.new_mrr > 0 ? `You added ${wholeMoney(goal.new_mrr, currency)} of new MRR in the last 30 days.` : "New MRR to reach in any 30 days."} step={1} of={1} scene="goal" level={goalHeight(amount, options)} next={{ label: "Save goal", run: () => void save(), busy, disabled: !text.trim() }}>
      <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Suggested goals">
        {options.map((o) => {
          const over = goalOver(o, goal.new_mrr);
          const on = amount === o;
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setText(plainAmount(o, code));
                setError("");
              }}
              className={`btn flex min-h-16 flex-col justify-center rounded-md border px-4 py-2 text-left ${on ? "border-brand bg-brand-soft text-brand" : "border-line-strong text-ink hover:bg-hover"}`}
            >
              <span className="num text-[18px] leading-6 font-semibold wrap-anywhere">{wholeMoney(o, currency)}</span>
              {over == null ? null : (
                <span className={`num flex items-center gap-1 text-[13px] leading-[18px] ${on ? "text-brand" : "text-muted"}`}>
                  <TrendingUp size={14} />
                  {fmtChange(over)}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-5">
        <Field label={`New MRR in 30 days, in ${code}`} error={error}>
          <Input
            inputMode="decimal"
            aria-label={`New MRR in 30 days, in ${code}`}
            aria-invalid={error ? true : undefined}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
          />
        </Field>
      </div>
    </Setup>
  );
}
