"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ClientConfig } from "@/components/AuthPage";
import { AuthFrame } from "@/components/AuthScreen";
import { Check, X } from "@/components/Icons";
import { postRetry } from "@/components/revenue";
import { Select } from "@/components/Select";
import { parseBoot, readPref, type Boot } from "@/components/shellState";
import { Button, Email, ErrorNote, Field, setTokenSource } from "@/components/ui";
import { plainError } from "@/lib/plainError";
import { retryResult } from "@/lib/retry";
import { authUrl } from "@/lib/signin";
import { browserClient } from "@/lib/supa";

const CAN = ["Read your traffic and visitors, with the names and emails you have", "Read your revenue, subscriptions and customers"];
const CANNOT = ["Change or delete anything", "See company names, or your Stripe account itself"];

/** `host` is the website the app sends people back to, or null for a program on this computer. */
export function Connect({ config, ask, name, host }: { config: ClientConfig; ask: Record<string, string>; name: string; host: string | null }) {
  const sb = useMemo(() => browserClient(config.url, config.key), [config.url, config.key]);
  const router = useRouter();
  const [boot, setBoot] = useState<Boot | null>(null);
  const [ws, setWs] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [run, setRun] = useState(0);

  useEffect(() => {
    let live = true;
    setTokenSource(async () => (await sb.auth.getSession()).data.session?.access_token ?? null);
    void (async () => {
      try {
        const { data } = await sb.auth.getSession();
        if (!data.session) return window.location.replace(authUrl(window.location.pathname, window.location.search));
        let pref: string | null = null;
        try {
          pref = readPref(window.localStorage);
        } catch {}
        const r = await retryResult(() => sb.rpc("boot", pref ? { p_pref: pref } : {}));
        const b = r.error ? null : parseBoot(r.data);
        if (!live) return;
        if (!b?.workspace) return setError("Couldn't open your workspace. Try again.");
        setBoot(b);
        setWs(b.workspace.id);
      } catch {
        if (live) setError("Couldn't open your workspace. Try again.");
      }
    })();
    return () => {
      live = false;
    };
  }, [sb, run]);

  async function allow() {
    setBusy(true);
    setError("");
    try {
      const { to } = await postRetry<{ to: string }>("/api/mcp/allow", { workspace_id: ws, ask });
      window.location.assign(to);
    } catch (e) {
      setError(plainError(e, "Couldn't connect it. Try again."));
      setBusy(false);
    }
  }

  if (!boot)
    return error ? (
      <AuthFrame>
        <div className="space-y-4">
          <ErrorNote message={error} />
          <Button
            onClick={() => {
              setError("");
              setRun((n) => n + 1);
            }}
          >
            Retry
          </Button>
        </div>
      </AuthFrame>
    ) : (
      <AuthFrame />
    );

  return (
    <AuthFrame>
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-title wrap-anywhere">Connect {name} to PulseARR?</h1>
          <p className="wrap-anywhere text-muted">
            {host ? (
              <>
                You’ll go back to <strong className="font-medium text-ink">{host}</strong>.
              </>
            ) : (
              <>
                You’ll go back to a program on <strong className="font-medium text-ink">this computer</strong>.
              </>
            )}{" "}
            Only allow it if you started this yourself.
          </p>
        </div>
        {boot.workspaces.length > 1 ? (
          <Field label="Workspace">
            <Select ariaLabel="Workspace" value={ws} options={boot.workspaces.map((w) => ({ value: w.id, label: w.name }))} onChange={setWs} />
          </Field>
        ) : null}
        <Can title="It can" lines={CAN} on />
        <Can title="It can’t" lines={CANNOT} />
        {error ? <ErrorNote message={error} /> : null}
        <div className="flex gap-2">
          <Button className="flex-1" busy={busy} onClick={() => void allow()}>
            Allow
          </Button>
          <Button className="flex-1" variant="secondary" disabled={busy} onClick={() => router.push("/overview")}>
            Cancel
          </Button>
        </div>
        <p className="text-small text-muted">
          Signed in as <Email>{boot.user.email ?? ""}</Email>. You can disconnect it in Settings at any time.
        </p>
      </div>
    </AuthFrame>
  );
}

const Can = ({ title, lines, on = false }: { title: string; lines: string[]; on?: boolean }) => (
  <div>
    <h2 className="mb-2 text-body font-medium">{title}</h2>
    <ul className="space-y-2">
      {lines.map((l) => (
        <li key={l} className={`flex gap-2 ${on ? "" : "text-muted"}`}>
          <span className={`flex h-5 shrink-0 items-center ${on ? "text-brand" : "text-muted"}`}>{on ? <Check size={16} /> : <X size={16} />}</span>
          {l}
        </li>
      ))}
    </ul>
  </div>
);

export const WrongRequest = () => (
  <AuthFrame>
    <div role="alert" className="space-y-2">
      <h1 className="text-title">This link isn’t right</h1>
      <p className="text-body text-muted">Go back to your AI app and connect PulseARR again.</p>
    </div>
  </AuthFrame>
);
