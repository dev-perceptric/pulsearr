"use client";

import { useState } from "react";
import type { MovementRow } from "@/lib/metrics";
import type { Dim } from "./breakdownState";
import { Again, Building, Coin, CreditCard, External, FileText, Flag, Globe, Monitor, Pointer, Question, TrendingDown, TrendingUp, Undo, UserCheck, UserMinus, UserPlus, Users } from "./Icons";
import { flagOf, logoOf, type LogoOf } from "./logos";
import type { SetupId } from "./setupState";
import type { FeedKind } from "./sourceState";
import { Avatar } from "./ui";

// The small picture beside a name: a company's logo, a country's flag, or one of our icons (docs/brand.md, "Icons").
// Always decoration, with the name written next to it. The files are our own (public/logos, public/flags), so showing one
// never tells another company who is looking at what.

type Icon = typeof Globe;
type Size = { size?: number };

const Picture = ({ src, size, onError, className = "" }: { src: string; size: number; onError?: () => void; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a small file, already the right shape
  <img src={src} width={size} height={size} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={onError} className={`shrink-0 object-contain ${className}`} style={{ width: size, height: size }} />
);

/** A company's logo by name, or `none` when we don't have it. */
export function Logo({ of, name, size = 18, none = null }: { of: LogoOf; name: string | null | undefined; none?: React.ReactNode } & Size) {
  const src = logoOf(of, name);
  return src ? <Picture src={src} size={size} /> : <>{none}</>;
}

export const StripeLogo = ({ size = 18 }: Size) => <Logo of="tool" name="Stripe" size={size} />;

/** A picture that may not load, with an icon in its place when it doesn't. */
function MaybePicture({ src, size, none, className }: { src: string | null; size: number; none: React.ReactNode; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return src && failed !== src ? <Picture src={src} size={size} onError={() => setFailed(src)} className={className} /> : <>{none}</>;
}

/** The thin edge keeps a flag with white in it round on a white page. */
export const CountryFlag = ({ code, size = 18 }: { code: string | null } & Size) => (
  <MaybePicture src={flagOf(code)} size={size} none={<Globe size={size} className="text-muted" />} className="tile-round outline outline-1 -outline-offset-1 outline-line-strong" />
);

/** The team's own website, by the icon it serves itself. In the demo the website is made up, so nothing is asked of it. */
export const SiteIcon = ({ domain, demo = false, size = 18 }: { domain: string; demo?: boolean } & Size) => <MaybePicture src={demo ? null : `https://${domain}/favicon.ico`} size={size} none={<Globe size={size} className="text-muted" />} />;

/** A traffic source: its logo, a pointer for people who came straight to the site, else its first letter. */
export function SourceIcon({ label, size = 18 }: { label: string } & Size) {
  if (label === "Direct") return <Pointer size={size} className="text-muted" />;
  return <Logo of="source" name={label} size={size} none={<Avatar square label={label} size={size} />} />;
}

/** The breakdowns whose rows have a picture of their own. Channels, pages, campaigns and devices are words only. */
export const PICTURED: readonly Dim[] = ["source", "country", "browser", "os"];

/** The logo or flag beside a value, for a breakdown that has them. `value` is null for the visitors without one. */
export function DimIcon({ by, value, known = true, size = 18 }: { by: Dim; value: string | null; known?: boolean } & Size) {
  if (!PICTURED.includes(by)) return null;
  if (value == null || !known) return <Question size={size} className="text-muted" />;
  if (by === "source") return <SourceIcon label={value} size={size} />;
  if (by === "country") return <CountryFlag code={value} size={size} />;
  if (by === "browser") return <Logo of="browser" name={value} size={size} none={<Globe size={size} className="text-muted" />} />;
  return <Logo of="os" name={value} size={size} none={<Monitor size={size} className="text-muted" />} />;
}

const EVENTS: Record<FeedKind | MovementRow["kind"] | "payment" | "pageview" | "goal" | "identify" | "link", Icon> = {
  signup: UserPlus,
  new: UserPlus,
  upgrade: TrendingUp,
  expansion: TrendingUp,
  downgrade: TrendingDown,
  contraction: TrendingDown,
  cancel: UserMinus,
  churn: UserMinus,
  reactivation: Again,
  failed_payment: CreditCard,
  payment: Coin,
  refund: Undo,
  pageview: FileText,
  goal: Flag,
  identify: UserCheck,
  link: External,
};
/** Something that happened: a customer's change in Stripe or a visitor's step. */
export function EventIcon({ kind, size = 16, className }: { kind: keyof typeof EVENTS; className?: string } & Size) {
  const I = EVENTS[kind];
  return <I size={size} className={className} />;
}

const SETUPS: Record<Exclude<SetupId, "stripe">, Icon> = { name: Building, site: Globe, goal: Flag, team: Users };
export function SetupIcon({ id, size = 18 }: { id: SetupId } & Size) {
  if (id === "stripe") return <StripeLogo size={size + 2} />;
  const I = SETUPS[id];
  return <I size={size} />;
}
