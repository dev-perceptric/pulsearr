"use client";

import { Link } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { askConfirm } from "@/components/Dialogs";
import { Figure } from "@/components/Figure";
import { KeyRound, Plug, Refresh, StripeIcon, Trash } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { StripeLogo } from "@/components/Marks";
import { postRetry, useSources } from "@/components/revenue";
import { ART, SettingsSection, SettingsTop } from "@/components/SettingsSection";
import { isAdmin } from "@/components/shellState";
import { importProgress, STATUS_LABEL, statusTone, type Source } from "@/components/sourceState";
import { notify } from "@/components/Undo";
import { announceChange, Badge, Button, buttonClass, Empty, ErrorNote, IconButton, Loading, Td, Th } from "@/components/ui";
import { fmtAgo, fmtNum } from "@/lib/format";
import { isHiccup } from "@/lib/retry";
import { plainError } from "@/lib/plainError";

// Settings → Sources: the Stripe accounts this workspace reads, each with its status, import progress and last sync,
// and disconnect. Connecting has its own setup (/setup/stripe), with the restricted-key fallback in /setup/key.

export function SourcesSettings() {
  const { sb, workspace } = useShell();
  const { data, error, reload } = useSources(sb, workspace.id);
  const admin = isAdmin(workspace.role);

  async function disconnect(s: Source) {
    const name = s.account_name ?? s.account_id;
    const ok = await askConfirm(`Disconnect ${name}?`, { body: "Every number imported from this account is deleted.", ok: "Disconnect", danger: true });
    if (!ok) return;
    try {
      await postRetry("/api/sources/delete", { source_id: s.id });
      reload();
      announceChange();
      notify(`${name} disconnected`);
    } catch (e) {
      notify(isHiccup(e) ? "Couldn't disconnect it." : plainError(e, "Couldn't disconnect it."), { label: "Retry", run: () => void disconnect(s) });
    }
  }

  const live = data?.sources.filter((s) => s.status !== "disconnected") ?? [];
  const connect = (
    <Link href="/setup/stripe" className={buttonClass()}>
      <StripeIcon />
      Connect Stripe
    </Link>
  );

  const synced = live.map((s) => s.last_synced_at ?? "").sort().at(-1);
  const busy = live.some((s) => s.status === "importing" || s.status === "connecting");
  return (
    <>
      {live.length ? (
        <SettingsTop
          title={live.length === 1 ? "1 Stripe account" : `${fmtNum(live.length)} Stripe accounts`}
          line={busy ? "Importing" : synced ? `Synced ${fmtAgo(synced)}` : "Not synced yet"}
          art={<Figure kind="patch" className={ART} />}
        />
      ) : null}
      <SettingsSection
        icon={Plug}
        title="Stripe"
        sub="The Stripe accounts PulseARR reads"
        action={
          admin ? (
            <>
              <Link href="/setup/key" className={buttonClass("secondary")}>
                <KeyRound size={16} />
                Use a read-only key
              </Link>
              {live.length ? connect : null}
            </>
          ) : undefined
        }
      >
        <div className="space-y-4">
          {!data ? (
            error ? (
              <div className="space-y-3">
                <ErrorNote message={error} />
                <Button variant="secondary" onClick={reload}>
                  <Refresh size={16} />
                  Retry
                </Button>
              </div>
            ) : (
              <Loading />
            )
          ) : !live.length ? (
            <div className="card">
              <Empty compact scene="plug" title="No Stripe account connected" action={admin ? connect : undefined}>
                {admin ? "Read-only access. First numbers in about 60 seconds." : "Ask an owner or admin to connect one."}
              </Empty>
            </div>
          ) : (
            <>
            <ul className="card lg:hidden" aria-label="Stripe accounts">
              {live.map((s) => (
                <SourceItem key={s.id} s={s} admin={admin} onDisconnect={() => void disconnect(s)} />
              ))}
            </ul>
            <div className="hidden overflow-x-auto card lg:block">
              <table className="w-full min-w-[560px] border-collapse">
                <thead>
                  <tr>
                    <Th>Account</Th>
                    <Th className="w-32">Status</Th>
                    <Th>Import</Th>
                    <Th className="w-32">Last sync</Th>
                    {admin ? (
                      <Th className="w-14">
                        <span className="sr-only">Actions</span>
                      </Th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {live.map((s) => (
                    <SourceRow key={s.id} s={s} admin={admin} onDisconnect={() => void disconnect(s)} />
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      </SettingsSection>
    </>
  );
}

function SourceRow({ s, admin, onDisconnect }: { s: Source; admin: boolean; onDisconnect: () => void }) {
  const p = importProgress(s.backfill);
  const importing = s.status === "importing" || s.status === "connecting";
  const name = s.account_name ?? s.account_id;
  return (
    <tr className="row-hover">
      <Td>
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          <StripeLogo />
          <span className="min-w-0 wrap-anywhere text-ink">{name}</span>
          {!s.livemode ? <Badge tone="amber">Test mode</Badge> : null}
          {s.kind === "stripe_key" ? <Badge>Key</Badge> : null}
        </span>
        {s.account_name ? <span className="block font-mono text-small wrap-anywhere text-muted">{s.account_id}</span> : null}
        {s.status === "error" && s.last_error ? <span className="mt-1 block text-small wrap-break-word text-danger">{plainError(s.last_error, "The sync stopped. Connect again.")}</span> : null}
      </Td>
      <Td>
        <Badge tone={statusTone(s.status)}>{STATUS_LABEL[s.status]}</Badge>
      </Td>
      <Td className="num text-muted">
        <span className="flex items-start gap-2">
          {importing ? <LoaderLine /> : null}
          <span className="min-w-0 wrap-break-word">{p.text || (importing ? "Starting" : "—")}</span>
        </span>
      </Td>
      <Td className="num text-muted">{s.last_synced_at ? fmtAgo(s.last_synced_at) : "—"}</Td>
      {admin ? (
        <Td className="text-right">
          <IconButton label={`Disconnect ${name}`} align="end" onClick={onDisconnect}>
            <Trash size={16} />
          </IconButton>
        </Td>
      ) : null}
    </tr>
  );
}

/** One account on a phone: the same facts as a table row, stacked. */
function SourceItem({ s, admin, onDisconnect }: { s: Source; admin: boolean; onDisconnect: () => void }) {
  const p = importProgress(s.backfill);
  const importing = s.status === "importing" || s.status === "connecting";
  const name = s.account_name ?? s.account_id;
  return (
    <li className="flex items-start gap-3 border-b border-line px-4 py-3 md:px-5 last:border-b-0">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex items-center gap-2 text-body text-ink">
          <StripeLogo />
          <span className="min-w-0 wrap-anywhere">{name}</span>
        </p>
        {s.account_name ? <p className="font-mono text-small wrap-anywhere text-muted">{s.account_id}</p> : null}
        <p className="flex flex-wrap items-center gap-2">
          <Badge tone={statusTone(s.status)}>{STATUS_LABEL[s.status]}</Badge>
          {!s.livemode ? <Badge tone="amber">Test mode</Badge> : null}
          {s.kind === "stripe_key" ? <Badge>Key</Badge> : null}
        </p>
        {s.status === "error" && s.last_error ? <p className="text-small wrap-break-word text-danger">{plainError(s.last_error, "The sync stopped. Connect again.")}</p> : null}
        {p.text || importing ? (
          <p className="num flex items-start gap-2 text-body text-muted">
            {importing ? <LoaderLine /> : null}
            <span className="min-w-0 wrap-break-word">{p.text || "Starting"}</span>
          </p>
        ) : null}
        <p className="num text-small text-muted">{s.last_synced_at ? `Synced ${fmtAgo(s.last_synced_at)}` : "Not synced yet"}</p>
      </div>
      {admin ? (
        <IconButton label={`Disconnect ${name}`} align="end" onClick={onDisconnect}>
          <Trash size={16} />
        </IconButton>
      ) : null}
    </li>
  );
}

/** The loader on the middle of its first line of text. */
const LoaderLine = () => (
  <span className="flex h-5 items-center text-brand">
    <Loader size={4} />
  </span>
);
