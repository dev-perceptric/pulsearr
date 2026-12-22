"use client";

import { useRouter } from "next/navigation";
import { fmtMoneySigned, fromMinor } from "@/lib/format";
import { CoinIcon } from "./NavIcons";
import { Otto } from "./Otto";
import { momentLine, type Moment } from "./overviewState";
import { Button, buttonClass } from "./ui";

// One big moment on its own: Otto cheering a new customer, or worried about one who canceled, with what happened, the
// MRR it changed and the way to the person's journey.

// Left, top, size, turn and color of each bit of confetti, in percent of the card.
const BITS: [number, number, number, number, string][] = [
  [6, 14, 14, 20, "bg-sun"], [13, 31, 11, -30, "bg-mint"], [4, 47, 13, 45, "bg-sky"], [21, 9, 10, -12, "bg-coral"], [22, 39, 9, 60, "bg-lilac"], [28, 21, 12, 15, "bg-sky"],
  [70, 24, 12, -20, "bg-mint"], [77, 37, 10, 35, "bg-sun"], [79, 8, 11, 50, "bg-lilac"], [87, 28, 14, -45, "bg-coral"], [94, 45, 12, 10, "bg-mint"], [92, 13, 13, -15, "bg-sky"],
];

export function MomentCard({ m, back }: { m: Moment; back: { label: string; onClick: () => void } }) {
  const router = useRouter();
  const won = m.kind === "signup";
  const code = m.currency.toUpperCase();
  return (
    <section className="card relative mx-auto flex max-w-3xl flex-col items-center px-6 py-10 text-center md:py-14" aria-labelledby="moment">
      {won ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {BITS.map(([x, y, size, turn, look], i) => (
            <span key={i} className={`confetti ${look}`} style={{ left: `${x}%`, top: `${y}%`, width: size, height: size, "--r": `${turn}deg`, "--d": `${(i % 6) * 60}ms` } as React.CSSProperties} />
          ))}
        </div>
      ) : null}
      <Otto mood={won ? "cheer" : "worried"} size={190} className="relative" />
      <h2 id="moment" className="relative mt-4 text-[32px] leading-10 font-black">
        {won ? "New customer!" : "A customer canceled"}
      </h2>
      <p className="relative mt-2 max-w-lg text-[17px] leading-7 wrap-anywhere">{momentLine(m)}</p>
      {m.amount ? (
        <p className="num relative mt-5 flex items-center gap-3 text-[26px] leading-9 font-black text-ink [&_svg]:size-9">
          <CoinIcon />
          {fmtMoneySigned(fromMinor(won ? m.amount : -m.amount, code), code)} MRR
        </p>
      ) : null}
      <div className="relative mt-7 flex w-full max-w-sm flex-col gap-3">
        {m.visitor ? (
          <Button className="min-h-12 wrap-anywhere" onClick={() => router.push(`/visitors/${m.visitor}`)}>
            {won ? `See ${m.who}’s journey` : "See what happened"}
          </Button>
        ) : null}
        <button type="button" onClick={back.onClick} className={`${buttonClass("secondary")} min-h-12`}>
          {back.label}
        </button>
      </div>
    </section>
  );
}
