"use client";

import { useRouter } from "./AppLink";
import { useShell } from "./AppShell";
import { ArrowRight, Globe, Refresh } from "./Icons";
import type { SceneKind } from "./Otto";
import { isAdmin } from "./shellState";
import { ToolIntro } from "./ToolIntro";
import { Button, ErrorNote, Loading } from "./ui";
import type { useSites } from "./visitors";

/** What a visitor screen shows before it can show visitors: loading, an error, no website yet, or no visit yet. Null
 *  once a website has sent something. */
export function useSiteIntro(sites: ReturnType<typeof useSites>, scene: SceneKind, title: string): React.ReactNode | null {
  const { workspace } = useShell();
  const router = useRouter();
  const admin = isAdmin(workspace.role);
  if (!sites.data)
    return sites.error ? (
      <div className="space-y-3">
        <ErrorNote message={sites.error} />
        <Button variant="secondary" onClick={sites.reload}>
          <Refresh size={16} />
          Retry
        </Button>
      </div>
    ) : (
      <Loading />
    );
  if (sites.data.some((s) => s.last_event_at)) return null;
  const added = sites.data[0];
  return (
    <ToolIntro
      scene={added ? "waiting" : scene}
      title={added ? "Waiting for the first visit" : title}
      lead={added ? `This page fills in when someone opens ${added.domain}.` : admin ? "Add your website to start." : "Ask an owner or admin to add your website."}
      action={admin ? <Button onClick={() => router.push(added ? `/setup/website?step=visit&site=${added.id}` : "/setup/website")}>{added ? null : <Globe size={16} />}{added ? "Finish setup" : "Add website"}{added ? <ArrowRight size={16} /> : null}</Button> : undefined}
    />
  );
}
