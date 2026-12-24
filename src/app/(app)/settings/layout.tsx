"use client";

import { usePathname, useRouter } from "next/navigation";
import { Bot, Briefcase, CreditCard, Globe, Plug, UserIcon, Users } from "@/components/Icons";
import { sectionOf, type SettingsSectionId } from "@/components/shellState";
import { usePlan } from "@/components/usePlan";
import { Page, TabNav, WIDE } from "@/components/ui";

// Settings: one section at a time, each a tab at its own address (/settings/team).
const TABS: { value: SettingsSectionId; label: string; icon: React.ReactNode }[] = [
  { value: "workspace", label: "Workspace", icon: <Briefcase /> },
  { value: "sources", label: "Sources", icon: <Plug /> },
  { value: "website", label: "Website", icon: <Globe /> },
  { value: "team", label: "Team", icon: <Users /> },
  { value: "ai", label: "AI apps", icon: <Bot /> },
  { value: "plan", label: "Plan", icon: <CreditCard /> },
  { value: "account", label: "Account", icon: <UserIcon /> },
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
