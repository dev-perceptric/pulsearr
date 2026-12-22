"use client";

import { useState } from "react";
import type { MetricId, MovementRow } from "@/lib/metrics";
import type { Dim } from "./breakdownState";
import { Activity, Again, Building, CalendarRange, ChartLine, CircleUser, CircleX, Coin, Coupon, CreditCard, FileText, Flag, Gauge, Gem, Globe, Handshake, House, LinkIcon, Mail, Megaphone, Monitor, Package, Paid, Percent, Pointer, Question, Receipt, Repeat, SearchIcon, Share, Shield, Smartphone, Social, Sparkles, Tablet, Tag, TrendingDown, TrendingUp, Undo, UserCheck, UserMinus, UserPlus, Users } from "./Icons";
import { flagOf, logoOf, type LogoOf } from "./logos";
import type { KpiId } from "./overviewState";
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
export function SourceIcon({ label, known = true, size = 18 }: { label: string; known?: boolean } & Size) {
  if (label === "Direct") return <Pointer size={size} className="text-muted" />;
  return <Logo of="source" name={label} size={size} none={<Avatar square label={known ? label : "?"} size={size} />} />;
}

const CHANNELS: Record<string, Icon> = { Direct: Pointer, "AI search": Sparkles, "Organic search": SearchIcon, Social, Email: Mail, Paid, Affiliate: Handshake, Referral: LinkIcon, Campaign: Megaphone };
const DEVICES: Record<string, Icon> = { Phone: Smartphone, Tablet, Computer: Monitor };
const own = (list: Record<string, Icon>, name: string | null): Icon | null => (name != null && Object.hasOwn(list, name) ? list[name]! : null);

/** What stands beside a value of any breakdown. `value` is null for the visitors without one. */
export function DimIcon({ by, value, known = true, size = 18, className = "text-muted" }: { by: Dim; value: string | null; known?: boolean; className?: string } & Size) {
  if (by === "source" && value != null) return <SourceIcon label={value} known={known} size={size} />;
  if (by === "country" && value != null) return <CountryFlag code={value} size={size} />;
  const line = (I: Icon) => <I size={size} className={className} />;
  if (value == null || !known) return line(Question);
  if (by === "browser") return <Logo of="browser" name={value} size={size} none={line(Globe)} />;
  if (by === "os") return <Logo of="os" name={value} size={size} none={line(Monitor)} />;
  if (by === "channel") return line(own(CHANNELS, value) ?? LinkIcon);
  if (by === "device") return line(own(DEVICES, value) ?? Monitor);
  if (by === "campaign") return line(Megaphone);
  return line(value === "/" ? House : FileText);
}

/** What a list can be grouped by. Channels keep the icon they have in the menu. */
export const DIM_ICONS = { channel: Share, source: LinkIcon, campaign: Megaphone, landing: FileText } as const;

const EVENTS: Record<FeedKind | MovementRow["kind"] | "pageview" | "goal" | "identify", Icon> = {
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
  refund: Undo,
  pageview: FileText,
  goal: Flag,
  identify: UserCheck,
};
/** Something that happened: a customer's change in Stripe or a visitor's step. */
export function EventIcon({ kind, size = 14 }: { kind: keyof typeof EVENTS } & Size) {
  const I = EVENTS[kind];
  return <I size={size} />;
}

const METRICS: Record<MetricId | KpiId, Icon> = {
  mrr: Repeat,
  arr: CalendarRange,
  net_new_mrr: ChartLine,
  new_mrr: Coin,
  expansion_mrr: TrendingUp,
  reactivation_mrr: Again,
  contraction_mrr: TrendingDown,
  churned_mrr: CircleX,
  active_customers: Users,
  new_customers: UserPlus,
  arpu: CircleUser,
  customer_churn_rate: UserMinus,
  revenue_churn_rate: TrendingDown,
  nrr: Percent,
  grr: Shield,
  ltv: Gem,
  quick_ratio: Gauge,
  visitors: Users,
  rate: Percent,
  per_visitor: CircleUser,
};
export function MetricIcon({ id, size = 16, className = "" }: { id: MetricId | KpiId; className?: string } & Size) {
  const I = METRICS[id];
  return <I size={size} className={className} />;
}

const READS: Record<string, Icon> = { customers: Users, products: Package, prices: Tag, coupons: Coupon, subscriptions: Repeat, invoices: Receipt, charges: CreditCard, refunds: Undo, events: Activity };
/** One kind of record PulseARR reads from Stripe. */
export function ReadIcon({ name, size = 16, className = "text-muted" }: { name: string; className?: string } & Size) {
  const I = READS[name] ?? FileText;
  return <I size={size} className={className} />;
}

const SETUPS: Record<Exclude<SetupId, "stripe">, Icon> = { name: Building, site: Globe, goal: Flag, team: Users };
export function SetupIcon({ id, size = 18 }: { id: SetupId } & Size) {
  if (id === "stripe") return <StripeLogo size={size + 2} />;
  const I = SETUPS[id];
  return <I size={size} />;
}
