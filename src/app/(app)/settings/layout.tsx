"use client";

import { usePathname, useRouter } from "next/navigation";
import { sectionOf, type SettingsSectionId } from "@/components/shellState";
import { usePlan } from "@/components/usePlan";
import { Page, TabNav, WIDE } from "@/components/ui";

// Settings: one section at a time, each a tab at its own address (/settings/team).
const TABS: { value: SettingsSectionId; label: string }[] = [
  { value: "workspace", label: "Workspace" },
  { value: "sources", label: "Sources" },
  { value: "website", label: "Website" },
  { value: "team", label: "Team" },
  { value: "plan", label: "Plan" },
  { value: "account", label: "Account" },
];

export default function SettingsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const billing = usePlan().status?.billing === true;
  const section = sectionOf(pathname);
  // No plan to see until plans are for sale.
  const tabs = TABS.filter((t) => t.value !== "plan" || billing || section === "plan");
  return (
    <Page title="Settings" tabs={<TabNav label="Settings" tabs={tabs} value={section} onChange={(s) => router.push(`/settings/${s}`)} />}>
      <div className={WIDE}>
        <div className="max-w-3xl space-y-10">{children}</div>
      </div>
    </Page>
  );
}
