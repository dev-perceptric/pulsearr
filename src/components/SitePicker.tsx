"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { setQuery } from "./revenue";
import { Select } from "./Select";
import type { useSites } from "./visitors";

// Which website the Overview, Visitors and Channels count, for teams with more than one. The pick stays in the address
// (?site=), and one that isn't the team's counts as all of them.

const ALL = "all";

export function useSitePick(sites: ReturnType<typeof useSites>): [string | null, React.ReactNode] {
  const query = useSearchParams();
  const [picked, setPicked] = useState(() => query.get("site"));
  const list = sites.data ?? [];
  const site = list.length > 1 ? (list.find((s) => s.id === picked)?.id ?? null) : null;
  return [
    site,
    list.length > 1 ? (
      <Select
        ariaLabel="Website"
        value={site ?? ALL}
        options={[{ value: ALL, label: "All websites" }, ...list.map((s) => ({ value: s.id, label: s.domain }))]}
        onChange={(v) => {
          const next = v === ALL ? null : v;
          setPicked(next);
          setQuery("site", next);
        }}
        className="btn edge-line h-10 min-w-40 rounded-md border border-line bg-panel px-3 text-[15px] font-semibold text-brand hover:bg-paper"
      />
    ) : null,
  ];
}
