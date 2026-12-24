"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, Building, Coin, Contact, Footprints, Grid, House, Menu, Settings, Share, Users } from "./Icons";
import { Lockup } from "./Logo";
import { Sheet } from "./Overlay";
import type { NavId } from "./shellState";
import { CONTROL, IconButton } from "./ui";

// The frame around every page (docs/brand.md, "The app's look"): the white sidebar with the logo and the screens, and the
// white work area. On phones the screens sit in a tab bar at the bottom, and the menu holds everything. The signed-in
// app (AppShell.tsx) and the public demo (DemoShell.tsx) both stand in it.

type NavItem = { id: NavId; href: string; label: string; Icon: typeof House };

export const NAV: readonly NavItem[] = [
  { id: "overview", href: "/overview", label: "Overview", Icon: House },
  { id: "revenue", href: "/revenue", label: "Revenue", Icon: Coin },
  { id: "customers", href: "/customers", label: "Customers", Icon: Contact },
  { id: "cohorts", href: "/cohorts", label: "Cohorts", Icon: Grid },
  { id: "visitors", href: "/visitors", label: "Visitors", Icon: Users },
  { id: "channels", href: "/channels", label: "Channels", Icon: Share },
  { id: "behavior", href: "/behavior", label: "Behavior", Icon: Footprints },
  { id: "feed", href: "/feed", label: "Feed", Icon: Bell },
  { id: "settings", href: "/settings/workspace", label: "Settings", Icon: Settings },
];

/** With Companies after Visitors, for a plan that has it. */
export const NAV_COMPANIES: readonly NavItem[] = NAV.flatMap((n) => (n.id === "visitors" ? [n, { id: "companies" as const, href: "/companies", label: "Companies", Icon: Building }] : [n]));

export const SCREEN_NAMES: Record<string, string> = Object.fromEntries(NAV_COMPANIES.map((n) => [n.id, n.label]));
/** A phone's tab bar has room for five. Customers, Cohorts and Behavior are in the menu, and with Companies there, so is the feed. */
const inTabs = (items: readonly NavItem[]) => items.filter((n) => n.id !== "settings" && n.id !== "customers" && n.id !== "cohorts" && n.id !== "behavior" && (n.id !== "feed" || items.length <= NAV.length));

export function AppFrame({
  items = NAV,
  base = "",
  picked,
  top,
  foot,
  children,
}: {
  items?: readonly NavItem[];
  /** In front of every address: "/demo" in the demo. */
  base?: string;
  picked: NavId | null;
  /** A bar over the whole frame. */
  top?: React.ReactNode;
  /** The bottom of the sidebar; `close` shuts the phone's menu. */
  foot: (close: () => void) => React.ReactNode;
  children: React.ReactNode;
}) {
  const [menu, setMenu] = useState(false);
  const close = () => setMenu(false);
  const home = `${base}/overview`;
  const side = (
    <div className="flex min-h-full flex-1 flex-col">
      {/* The logo stands level with a page's title, and the first screen with what's under it. */}
      <div className="mt-4 flex h-9 shrink-0 items-center px-6 md:mt-6">
        <Link href={home} onClick={close} className="flex rounded-xs" aria-label="PulseARR home">
          <Lockup size={24} />
        </Link>
      </div>
      <nav aria-label="Main" className="mt-6 flex flex-col gap-1 px-3 pb-4">
        {items.map((n) => {
          const on = picked === n.id;
          return (
            <Link
              key={n.id}
              href={base + n.href}
              onClick={close}
              aria-current={on ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-1 font-medium transition-colors duration-[var(--dur-hover)] ${CONTROL} ${on ? "bg-brand-soft text-brand" : "text-muted hover:bg-hover hover:text-ink"}`}
            >
              <n.Icon size={16} />
              {n.label}
            </Link>
          );
        })}
      </nav>
      {foot(close)}
    </div>
  );
  return (
    <div className="flex h-dvh flex-col bg-panel">
      {top}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className="hidden w-[var(--sidebar-width)] shrink-0 flex-col border-r border-line bg-shell md:flex">{side}</aside>
        <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-shell pr-2 pl-4 md:hidden">
          <Link href={home} className="flex rounded-xs" aria-label="PulseARR home">
            <Lockup size={24} />
          </Link>
          <IconButton label="Menu" align="end" onClick={() => setMenu(true)} aria-expanded={menu}>
            <Menu size={20} />
          </IconButton>
        </header>
        <Sheet open={menu} onClose={close} side="left" label="Menu" over>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-shell">{side}</div>
        </Sheet>
        <main className="min-h-0 min-w-0 flex-1 bg-panel">{children}</main>
        <nav aria-label="Screens" className="flex shrink-0 justify-around border-t border-line bg-shell px-1 pt-2 pb-[max(6px,env(safe-area-inset-bottom))] md:hidden">
          {inTabs(items).map((n) => (
            <Link
              key={n.id}
              href={base + n.href}
              aria-current={picked === n.id ? "page" : undefined}
              className={`flex min-h-12 min-w-14 flex-col items-center justify-center gap-1 rounded-md text-small font-medium ${picked === n.id ? "text-brand" : "text-muted"}`}
            >
              <n.Icon size={20} />
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
