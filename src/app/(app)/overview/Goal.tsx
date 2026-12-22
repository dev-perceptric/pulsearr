"use client";

import { useState } from "react";
import { Link } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { askConfirm } from "@/components/Dialogs";
import { Flag } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { Modal } from "@/components/Overlay";
import { goalProgress, wholeMoney, type Overview } from "@/components/overviewState";
import { rpcWrite } from "@/components/rpcWrite";
import { isAdmin } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { Button, Field, Input } from "@/components/ui";
import { fmtPercent, fromMinor, parseMoney } from "@/lib/format";

// New MRR the team wants to reach in any 30 days, whatever range the screen shows. Owners and admins set it; members
// see it once there is one.

export function Goal({ goal, currency, onChange }: { goal: Overview["goal"]; currency: string; onChange: () => void }) {
  const { workspace } = useShell();
  const [open, setOpen] = useState(false);
  const admin = isAdmin(workspace.role);
  const p = goalProgress(goal);
  if (!p && !admin) return null;
  const money = (n: number) => wholeMoney(n, currency);
  return (
    <section className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] leading-6" aria-labelledby="goal">
      <h2 id="goal" className="flex items-center gap-2 tracking-normal">
        <Flag size={16} className="text-brand" />
        30-day goal
      </h2>
      {p && goal.target ? (
        <>
          <p className="num wrap-anywhere text-muted">
            {money(goal.new_mrr)} of {money(goal.target)} new MRR
          </p>
          <div className="goal min-w-40 flex-1 max-sm:basis-full sm:max-w-[420px]" role="progressbar" aria-label="30-day goal" aria-valuenow={Math.round(p.part * 100)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={fmtPercent(p.part)}>
            {p.part > 0 ? <span style={{ width: `max(6px, ${p.part * 100}%)` }} /> : null}
          </div>
          <p className="num text-muted">{p.left ? `${money(p.left)} to go` : "Goal reached"}</p>
        </>
      ) : (
        <p className="num wrap-anywhere text-muted">{money(goal.new_mrr)} new MRR in the last 30 days</p>
      )}
      {admin && !p ? (
        <Link href="/setup/goal" className="rounded-xs font-medium text-brand hover:underline">
          Set a goal
        </Link>
      ) : admin ? (
        <button type="button" className="rounded-xs font-medium text-brand hover:underline" onClick={() => setOpen(true)}>
          Edit
        </button>
      ) : null}
      {open ? <GoalDialog target={goal.target} currency={currency} onClose={() => setOpen(false)} onChange={onChange} /> : null}
    </section>
  );
}

function GoalDialog({ target, currency, onClose, onChange }: { target: number | null; currency: string; onClose: () => void; onChange: () => void }) {
  const { sb, workspace } = useShell();
  const code = currency.toUpperCase();
  const [text, setText] = useState(target ? String(fromMinor(target, code)) : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function write(amount: number | null) {
    setBusy(true);
    const r = await rpcWrite(sb, "set_goal", { p_ws: workspace.id, p_amount: amount });
    setBusy(false);
    if (!r.ok) return setError(r.message);
    onChange();
    onClose();
    notify(amount ? "Goal saved" : "Goal deleted");
  }
  const save = () => {
    const amount = parseMoney(text, code);
    if (!amount) return setError("Use a number above zero, like 6000.");
    void write(amount);
  };
  const remove = async () => {
    if (await askConfirm("Delete the goal?", { ok: "Delete", danger: true })) void write(null);
  };
  return (
    <Modal
      title="30-day goal"
      onClose={onClose}
      submit
      locked={busy}
      footer={
        <>
          {target ? (
            <Button variant="danger" className="mr-auto" onClick={() => void remove()} disabled={busy}>
              Delete
            </Button>
          ) : null}
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!text.trim() || busy} aria-busy={busy}>
            {busy ? <Loader size={4} className="text-white" /> : null}
            Save
          </Button>
        </>
      }
    >
      <Field label={`New MRR in 30 days, in ${code}`} error={error}>
        <Input
          autoFocus
          inputMode="decimal"
          aria-label={`New MRR in 30 days, in ${code}`}
          aria-invalid={Boolean(error)}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          placeholder="6,000"
        />
      </Field>
    </Modal>
  );
}
