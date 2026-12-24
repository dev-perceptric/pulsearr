"use client";

import { useRouter } from "@/components/AppLink";
import { TabNav } from "@/components/ui";

const TABS = [
  { value: "summary", label: "Summary" },
  { value: "explore", label: "Explore" },
] as const;
type Tab = (typeof TABS)[number]["value"];

/** The Overview's two views of the same visitors: days, website and filters go along in the address. */
export function OverviewTabs({ value }: { value: Tab }) {
  const router = useRouter();
  return <TabNav label="Overview" value={value} tabs={[...TABS]} onChange={(t) => t !== value && router.push(`/overview${t === "explore" ? "/explore" : ""}${window.location.search}`)} />;
}
