"use client";

import { Building } from "./Icons";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { DEMO, DEMO_API, DEMO_BASE } from "@/lib/demo";
import { AppFrame, NAV, SCREEN_NAMES } from "./AppFrame";
import { ShellCtx, type Shell } from "./AppShell";
import { DialogHost } from "./Dialogs";
import { PageBoundary } from "./PageBoundary";
import { navOf } from "./shellState";
import { UndoHost } from "./Undo";
import { AppCtx, buttonClass, Loading } from "./ui";

// The public demo around the app's own screens (docs/demo.md): the made-up company Acme, seen by a member who can look
// at everything and change nothing. Its client only talks to /api/demo and keeps no session, so someone signed in to
// their own workspace in the same browser stays signed in and never sees it mixed in here.

const ITEMS = NAV.filter((n) => n.id !== "settings");
const JOIN = "https://pulsearr.com/#start";
const nothing = async () => {};

let client: SupabaseClient | null = null;
const demoClient = () =>
  (client ??= createClient(window.location.origin + DEMO_API, "demo", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "pulsearr-demo" },
  }));

const never = () => () => {};

export function DemoShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  // The screens start in the browser, as they do in the app: today is the reader's own.
  const here = useSyncExternalStore(never, () => true, () => false);
  const shell = useMemo<Shell | null>(() => {
    if (!here) return null;
    const workspace = { id: DEMO.workspace, name: DEMO.name, role: "member" as const };
    return { sb: demoClient(), user: { id: DEMO.user, email: null }, workspace, workspaces: [workspace], switchWorkspace: () => {}, refreshBoot: nothing, signOut: nothing, demo: true };
  }, [here]);
  const appInfo = useMemo(
    () => ({ workspace: { id: DEMO.workspace, name: DEMO.name }, user: { id: DEMO.user, email: null }, role: "member" as const, navigate: (p: string) => router.push(DEMO_BASE + p) }),
    [router],
  );
  const picked = navOf(pathname.slice(DEMO_BASE.length));
  return (
    <>
      <AppFrame
        items={ITEMS}
        base={DEMO_BASE}
        picked={picked}
        top={
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-brand-soft px-4 py-2 md:px-6">
            <p className="text-[14px] leading-6 font-medium text-ink">Sample data</p>
            <a href={JOIN} className={buttonClass("primary", true)}>
              Join the beta
            </a>
          </div>
        }
        foot={() => (
          <p className="mt-auto flex items-center gap-2 border-t border-line px-5 py-4 text-[14px] leading-5 text-muted">
            <Building size={16} />
            <span className="min-w-0 wrap-anywhere">{DEMO.name}</span>
          </p>
        )}
      >
        {shell ? (
          <ShellCtx.Provider value={shell}>
            <AppCtx.Provider value={appInfo}>
              <PageBoundary name={SCREEN_NAMES[picked ?? ""] ?? "This page"} resetKey={pathname}>
                {children}
              </PageBoundary>
            </AppCtx.Provider>
          </ShellCtx.Provider>
        ) : (
          <Loading />
        )}
      </AppFrame>
      <DialogHost />
      <UndoHost />
    </>
  );
}
