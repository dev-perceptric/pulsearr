"use client";

import { useState } from "react";
import { useRouter } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { External, KeyRound } from "@/components/Icons";
import { ReadIcon, StripeLogo } from "@/components/Marks";
import { postRetry } from "@/components/revenue";
import { Setup, useStep } from "@/components/Setup";
import { looksLikeKey } from "@/components/sourceState";
import { notify } from "@/components/Undo";
import { announceChange, buttonClass, Field, Input } from "@/components/ui";
import { plainError } from "@/lib/plainError";
import { isHiccup } from "@/lib/retry";
import { KEY_READS } from "@/lib/stripe/reads";

// The fallback for when Stripe's own approval page can't be used: a read-only restricted key. Settings → Sources and a
// failed connect link here, nothing else does.

const STEPS = ["Press Create secret key, say you’re building your own integration, and choose custom permissions.", "Search for each of these and set it to Read. Leave everything else at None.", "Give it a name, press Create key and copy it. It starts with rk_."];

export function KeySetup() {
  const { workspace } = useShell();
  const router = useRouter();
  const [query, go] = useStep("/setup/key");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const value = key.trim();

  async function save() {
    if (!looksLikeKey(value)) return setError("That doesn't look like a Stripe key. It starts with rk_live_ or rk_test_.");
    setBusy(true);
    setError("");
    try {
      const r = await postRetry<{ ok?: boolean; error?: string }>("/api/sources/key", { workspace_id: workspace.id, key: value });
      if (r.error || r.ok === false) throw new Error(r.error ?? "Stripe didn't accept that key.");
      announceChange();
      router.push("/setup/stripe?step=import");
    } catch (e) {
      setBusy(false);
      if (isHiccup(e)) notify("Couldn't reach PulseARR.", { label: "Retry", run: () => void save() });
      else setError(plainError(e, "Stripe didn't accept that key."));
    }
  }

  if (query.get("step") !== "paste")
    return (
      <Setup
        title="Make a read-only key"
        lead="A key that can only read. You can delete it in Stripe at any time."
        step={1}
        of={2}
        scene="plug"
        next={{ label: "I have the key", run: () => go("paste") }}
        more={
          <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noreferrer" className={buttonClass("secondary")}>
            <StripeLogo size={16} />
            Open API keys in Stripe
            <External size={16} />
          </a>
        }
      >
        <ol className="card">
          {STEPS.map((s, i) => (
            <li key={s} className="flex gap-3 border-b border-line px-4 py-3 text-[15px] leading-6 last:border-b-0">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-xs bg-brand-soft text-[13px] font-medium text-brand tabular-nums" aria-hidden="true">
                {i + 1}
              </span>
              <div className="min-w-0 wrap-break-word">
                {s}
                {i === 1 ? (
                  <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Permissions to set to Read">
                    {KEY_READS.map((r) => (
                      <li key={r.permission} className="flex items-center gap-1.5 rounded-xs bg-paper px-1.5 font-mono text-[13px] leading-6">
                        <ReadIcon name={r.path.slice(4)} size={14} />
                        {r.permission}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </Setup>
    );

  return (
    <Setup title="Paste the key" lead="It’s checked with Stripe, then stored encrypted." step={2} of={2} scene="plug" level={value ? 1 : 0.3} onBack={() => go("make")} next={{ label: "Connect", run: () => void save(), busy, disabled: !value }}>
      <Field label="Read-only key" error={error}>
        <Input
          autoFocus
          icon={<KeyRound size={16} />}
          value={key}
          onChange={(e) => {
            setKey(e.target.value);
            setError("");
          }}
          placeholder="rk_live_…"
          autoComplete="off"
          spellCheck={false}
          aria-label="Read-only key"
          aria-invalid={error ? true : undefined}
          className="font-mono"
        />
      </Field>
    </Setup>
  );
}
