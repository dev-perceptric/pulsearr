"use client";

import { useRouter } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { Refresh } from "@/components/Icons";
import { MomentCard } from "@/components/MomentCard";
import { Button, Empty, ErrorNote, Loading, Page, useLoad, WIDE } from "@/components/ui";
import { loadMoment } from "@/components/visitors";

// One new or canceled customer from the feed, on its own (docs/m7-visitors.md section 8).

export function MomentScreen({ id }: { id: string }) {
  const { sb, workspace } = useShell();
  const router = useRouter();
  const key = `moment:${workspace.id}:${id}`;
  const load = useLoad(async () => ({ moment: await loadMoment(sb, workspace.id, id) }), key, key);
  const back = { label: "Back to feed", onClick: () => router.push("/feed") };
  const m = load.data?.moment;
  return (
    <Page title={m ? (m.kind === "signup" ? "Started paying" : "Canceled") : "Event"} crumbs={[{ label: "Feed", onClick: back.onClick }]}>
      {m ? (
        <MomentCard m={m} back={back} />
      ) : load.data ? (
        <Empty scene="search" title="This event is gone" action={<Button onClick={back.onClick}>{back.label}</Button>} />
      ) : load.error ? (
        <div className={`${WIDE} space-y-3`}>
          <ErrorNote message={load.error} />
          <Button variant="secondary" onClick={load.reload}>
            <Refresh size={16} />
            Retry
          </Button>
        </div>
      ) : (
        <Loading />
      )}
    </Page>
  );
}
