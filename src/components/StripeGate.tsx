"use client";

import { Link } from "./AppLink";
import { useShell } from "./AppShell";
import { Plug, Refresh, StripeIcon } from "./Icons";
import type { SceneKind } from "./Otto";
import type { Sources, useSources } from "./revenue";
import { isAdmin } from "./shellState";
import { dashboardState, importProgress, type Source } from "./sourceState";
import { ToolIntro } from "./ToolIntro";
import { Button, buttonClass, Empty, ErrorNote, WIDE } from "./ui";
import { plainError } from "@/lib/plainError";

// What a screen built on Stripe's numbers shows before there are any: the first screen with "Connect Stripe", the first
// import's progress, or what went wrong. Once Stripe is live it draws the screen itself.

export function StripeGate({ src, scene, title, lead, skeleton, children }: { src: ReturnType<typeof useSources>; scene: SceneKind; title: string; lead?: string; skeleton: React.ReactNode; children: (data: Sources) => React.ReactNode }) {
  const { workspace } = useShell();
  if (!src.data) return src.error ? <LoadError message={src.error} onRetry={src.reload} /> : skeleton;
  const state = dashboardState(src.data.sources);
  if (state === "live") return children(src.data);
  if (state === "importing") return <Importing sources={src.data.sources} />;
  if (state === "error")
    return (
      <Empty
        scene="unplugged"
        title="Stripe needs a look"
        action={
          <Link href="/settings/sources" className={buttonClass("primary")}>
            <Plug size={16} />
            Open Sources
          </Link>
        }
      >
        {plainError(src.data.sources.find((s) => s.last_error)?.last_error ?? "", "The import stopped. Open Sources to connect again.")}
      </Empty>
    );
  const admin = isAdmin(workspace.role);
  return (
    <ToolIntro
      scene={scene}
      title={title}
      lead={admin ? lead : "Ask an owner or admin to connect Stripe."}
      action={admin ? (
        <Link href="/setup/stripe" className={buttonClass()}>
          <StripeIcon />
          Connect Stripe
        </Link>
      ) : undefined}
    />
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={`${WIDE} space-y-3`}>
      <ErrorNote message={message} />
      <Button variant="secondary" onClick={onRetry}>
        <Refresh size={16} />
        Retry
      </Button>
    </div>
  );
}

function Importing({ sources }: { sources: Source[] }) {
  const busy = sources.filter((s) => s.status === "importing" || s.status === "connecting");
  const text = busy
    .map((s) => importProgress(s.backfill).text)
    .filter(Boolean)
    .join(", ");
  return (
    <Empty scene="coins" title="Importing from Stripe">
      <p className="num" role="status">
        {text || "Reading your Stripe account"}
      </p>
    </Empty>
  );
}
