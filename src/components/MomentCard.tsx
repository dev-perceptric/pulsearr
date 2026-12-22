"use client";

import { useRouter } from "./AppLink";
import { ArrowLeft, UserIcon } from "./Icons";
import { fmtMoneySigned, fromMinor } from "@/lib/format";
import { Scene } from "./Otto";
import { momentLine, type Moment } from "./overviewState";
import { Button, buttonClass } from "./ui";

// One big moment on its own: Otto cheering a new customer, or worried about one who canceled, with what happened, the
// MRR it changed and the way to the person's journey.

export function MomentCard({ m, back }: { m: Moment; back: { label: string; onClick: () => void } }) {
  const router = useRouter();
  const won = m.kind === "signup";
  const code = m.currency.toUpperCase();
  return (
    <section className="card rise mx-auto flex max-w-3xl flex-col items-center px-6 pt-4 pb-10 text-center md:pt-6 md:pb-14" aria-labelledby="moment">
      <Scene kind={won ? "won" : "bye"} size={280} />
      <h2 id="moment" className="mt-3 text-[28px] leading-9 font-semibold">
        {won ? "New customer!" : "A customer canceled"}
      </h2>
      <p className="mt-2 max-w-lg text-[17px] leading-7 wrap-anywhere">{momentLine(m)}</p>
      {m.amount ? (
        <p className="num mt-4 text-[24px] leading-8 font-medium text-ink">
          {fmtMoneySigned(fromMinor(won ? m.amount : -m.amount, code), code)} MRR
        </p>
      ) : null}
      <div className="mt-7 flex w-full max-w-sm flex-col gap-3">
        {m.visitor ? (
          <Button className="wrap-anywhere" onClick={() => router.push(`/visitors/${m.visitor}`)}>
            <UserIcon size={16} />
            {won ? `See ${m.who}’s journey` : "See what happened"}
          </Button>
        ) : null}
        <button type="button" onClick={back.onClick} className={buttonClass("secondary")}>
          <ArrowLeft size={16} />
          {back.label}
        </button>
      </div>
    </section>
  );
}
