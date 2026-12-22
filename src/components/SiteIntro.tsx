"use client";

import { useRouter } from "next/navigation";
import { useShell } from "./AppShell";
import type { DrawingKind } from "./Drawing";
import { isAdmin } from "./shellState";
import { ToolIntro } from "./ToolIntro";
import { Button, ErrorNote, Loading } from "./ui";
import type { useSites } from "./visitors";

/** What a visitor screen shows before it can show visitors: loading, an error, no website yet, or no visit yet. Null
 *  once a website has sent something. */
export function useSiteIntro(sites: ReturnType<typeof useSites>, drawing: DrawingKind, title: string): React.ReactNode | null {
  const { workspace } = useShell();
  const router = useRouter();
  const admin = isAdmin(workspace.role);
  if (!sites.data)
    return sites.error ? (
      <div className="space-y-3">
        <ErrorNote message={sites.error} />
        <Button variant="secondary" onClick={sites.reload}>
          Retry
        </Button>
      </div>
    ) : (
      <Loading />
    );
  if (sites.data.some((s) => s.last_event_at)) return null;
  const added = sites.data.length > 0;
  return (
    <ToolIntro
      drawing={drawing}
      title={added ? "Waiting for the first visit" : title}
      lead={admin ? (added ? undefined : "Add your website to start.") : added ? undefined : "Ask an owner or admin to add your website."}
      action={admin ? <Button onClick={() => router.push("/settings/website")}>{added ? "Get the code" : "Add website"}</Button> : undefined}
    />
  );
}
