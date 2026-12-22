"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu } from "./Icons";
import { Lockup } from "./Logo";
import { BellIcon, CoinIcon, CupIcon, GearIcon, HomeIcon, PeopleIcon } from "./NavIcons";
import { Sheet } from "./Overlay";
import type { NavId } from "./shellState";
import { IconButton } from "./ui";

// The frame around every page (docs/brand.md, "The app's look"): the white sidebar with the logo and the screens, and the
// white work area. On phones the screens sit in a tab bar at the bottom, and the menu holds everything. The signed-in
// app (AppShell.tsx) and the public demo (DemoShell.tsx) both stand in it.

type NavItem = { id: NavId; href: string; label: string; icon: React.ReactNode };

export const NAV: readonly NavItem[] = [
  { id: "overview", href: "/overview", label: "Overview", icon: <HomeIcon /> },
  { id: "revenue", href: "/revenue", label: "Revenue", icon: <CoinIcon /> },
  { id: "visitors", href: "/visitors", label: "Visitors", icon: <PeopleIcon /> },
  { id: "channels", href: "/channels", label: "Channels", icon: <CupIcon /> },
  { id: "feed", href: "/feed", label: "Feed", icon: <BellIcon /> },
  { id: "settings", href: "/settings/workspace", label: "Settings", icon: <GearIcon /> },
];

export const SCREEN_NAMES: Record<string, string> = Object.fromEntries(NAV.map((n) => [n.id, n.label]));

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
      <div className="flex min-h-[72px] shrink-0 items-center px-6">
        <Link href={home} onClick={close} className="flex rounded-xs" aria-label="PulseARR home">
          <Lockup size={28} />
        </Link>
      </div>
      <nav aria-label="Main" className="flex flex-col gap-1 px-3 py-2">
        {items.map((n) => {
          const on = picked === n.id;
          return (
            <Link
              key={n.id}
              href={base + n.href}
              onClick={close}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-12 items-center gap-3.5 rounded-md border px-3 py-1.5 text-[16px] font-semibold transition-colors duration-[var(--dur-hover)] ease-[var(--ease)] ${on ? "border-sky bg-brand-soft text-brand" : "border-transparent text-muted hover:bg-hover hover:text-ink"}`}
            >
              {n.icon}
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
            <Lockup size={28} />
          </Link>
          <IconButton label="Menu" align="end" onClick={() => setMenu(true)} aria-expanded={menu}>
            <Menu size={20} />
          </IconButton>
        </header>
        <Sheet open={menu} onClose={close} side="left" label="Menu" over>
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-shell">{side}</div>
        </Sheet>
        <main className="min-h-0 min-w-0 flex-1 bg-panel">{children}</main>
        <nav aria-label="Screens" className="flex shrink-0 justify-around border-t border-line bg-shell px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] md:hidden">
          {items
            .filter((n) => n.id !== "settings")
            .map((n) => (
              <Link
                key={n.id}
                href={base + n.href}
                aria-label={n.label}
                aria-current={picked === n.id ? "page" : undefined}
                className={`flex size-12 items-center justify-center rounded-md border ${picked === n.id ? "border-sky bg-brand-soft" : "border-transparent"}`}
              >
                {n.icon}
              </Link>
            ))}
        </nav>
      </div>
    </div>
  );
}
