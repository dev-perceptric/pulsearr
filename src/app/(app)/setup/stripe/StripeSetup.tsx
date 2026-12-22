"use client";

import { useEffect, useState } from "react";
import { Link, useRouter } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { ConnectStripe } from "@/components/ConnectStripe";
import { Check, Refresh } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { ReadIcon } from "@/components/Marks";
import { useSources } from "@/components/revenue";
import { Setup, SetupDone, useStep } from "@/components/Setup";
import { importRows, stripeStep } from "@/components/setupState";
import { connectError, importProgress, type Source } from "@/components/sourceState";
import { Button, ErrorNote } from "@/components/ui";
import { fmtNum } from "@/lib/format";
import { plainError } from "@/lib/plainError";

// Connect Stripe: what we read, Stripe's own approval page, then the import as it runs. Stripe sends people back here,
// with ?step=import when it worked and ?error=<code> when it didn't.

const READ = [["customers", "Customers and subscriptions"], ["invoices", "Invoices, charges and refunds"], ["products", "Products, prices and coupons"]] as const;

export function StripeSetup() {
  const { sb, workspace } = useShell();
  const router = useRouter();
  const [query, go] = useStep("/setup/stripe");
  const { data, error, reload } = useSources(sb, workspace.id);
  // Read ?error= once, then take it out of the address so a reload doesn't show it again.
  const [code] = useState(() => query.get("error") ?? "");
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("error")) return;
    url.searchParams.delete("error");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, []);

  if (!data && query.get("step") === "import")
    return (
      <Setup title="Importing from Stripe" scene="coins" step={2} of={2}>
        {error ? (
          <div className="space-y-3">
            <ErrorNote message={error} />
            <Button type="button" variant="secondary" onClick={reload}>
              <Refresh size={16} />
              Retry
            </Button>
          </div>
        ) : (
          <Loader className="text-brand" />
        )}
      </Setup>
    );

  const { at, source } = stripeStep(query.get("step"), data?.sources ?? []);
  if (at === "import") return <Importing s={source!} />;
  if (at === "done") {
    const read = importProgress(source!.backfill).text;
    return <SetupDone id="stripe" title="Stripe is connected" lead={read ? `Read ${read} from ${source!.account_name ?? source!.account_id}.` : `${source!.account_name ?? source!.account_id} is live.`} scene="plug" open={{ label: "Open Revenue", href: "/revenue" }} />;
  }
  if (at === "error")
    return (
      <Setup title="The import stopped" lead={plainError(source!.last_error ?? "", "Connect Stripe again to carry on.")} scene="unplugged" more={<ConnectStripe label="Connect again" />} onBack={() => router.push("/setup")} />
    );

  const on = (data?.sources ?? []).filter((s) => s.status !== "disconnected");
  return (
    <Setup
      title={on.length ? "Connect another Stripe account" : "Connect Stripe"}
      lead="You approve it on Stripe’s own page. Access is read-only, so PulseARR can’t change anything there."
      step={1}
      of={2}
      scene="plug"
      more={
        <>
          <ConnectStripe label="Continue to Stripe" />
          {on.length ? (
            <Button type="button" variant="secondary" onClick={() => go("import")}>
              See the import
            </Button>
          ) : null}
        </>
      }
    >
      <div className="space-y-4">
        {code ? <ErrorNote message={connectError(code)} /> : null}
        {code === "setup" ? (
          <p className="text-[15px]">
            <Link href="/setup/key" className="rounded-xs font-medium text-brand hover:underline">
              Use a restricted key
            </Link>
          </p>
        ) : null}
        <ul className="card" aria-label="What PulseARR reads">
          {READ.map(([name, text]) => (
            <li key={name} className="flex min-h-11 items-center gap-3 border-b border-line px-4 py-2 text-[15px] leading-5 last:border-b-0">
              <ReadIcon name={name} size={18} className="text-brand" />
              {text}
            </li>
          ))}
        </ul>
        {on.length ? <p className="text-[14px] leading-5 wrap-anywhere text-muted">Connected: {on.map((s) => s.account_name ?? s.account_id).join(", ")}</p> : null}
      </div>
    </Setup>
  );
}

function Importing({ s }: { s: Source }) {
  const router = useRouter();
  const { rows, part } = importRows(s.backfill);
  return (
    <Setup title="Importing from Stripe" lead="It keeps going if you leave this page." scene="coins" step={2} of={2} level={part} next={{ label: "Carry on with setup", run: () => router.push("/setup") }}>
      <div className="goal mb-4" role="progressbar" aria-label="Import" aria-valuemin={0} aria-valuemax={rows.length} aria-valuenow={rows.filter((r) => r.done).length}>
        <span style={{ width: `max(6px, ${part * 100}%)`, transition: "width var(--dur-panel) var(--ease)" }} />
      </div>
      <ul className="card grid sm:grid-cols-2" aria-label="What was read">
        {rows.map((r) => (
          <li key={r.key} className="-mb-px flex min-h-11 items-center gap-3 border-b border-line px-4 py-2 text-[15px] leading-5">
            <ReadIcon name={r.key} />
            <span className="min-w-0 flex-1">{r.label}</span>
            <span className="num text-muted">{r.done || r.count ? fmtNum(r.count) : ""}</span>
            <span className="flex size-4 shrink-0 items-center justify-center">{r.done ? <Check size={16} className="text-brand" /> : <Loader size={4} className="text-visits" />}</span>
            <span className="sr-only">{r.done ? "read" : "reading"}</span>
          </li>
        ))}
      </ul>
    </Setup>
  );
}
