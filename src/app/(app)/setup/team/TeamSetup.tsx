"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { Check, Mail, Shield, UserIcon, X } from "@/components/Icons";
import { rpcWrite } from "@/components/rpcWrite";
import { Setup, SetupDone, useStep, useTeam } from "@/components/Setup";
import { parseEmails } from "@/components/setupState";
import { announceChange, Field, IconButton, Segmented, TextArea } from "@/components/ui";
import { fmtNum } from "@/lib/format";

// Invite your team: who, what they can do, then a last look before the emails go out. Anyone it couldn't send to stays
// in the list with the reason.

type Role = "member" | "admin";
const ROLES: { value: Role; label: string; icon: React.ReactNode; text: string }[] = [
  { value: "member", label: "Member", icon: <UserIcon size={16} />, text: "Sees every number. Can’t change the setup." },
  { value: "admin", label: "Admin", icon: <Shield size={16} />, text: "Can also connect Stripe, add websites and invite people." },
];
const many = (n: number) => `${fmtNum(n)} ${n === 1 ? "invite" : "invites"}`;

export function TeamSetup() {
  const { sb, workspace } = useShell();
  const [query, go] = useStep("/setup/team");
  const team = useTeam();
  const [text, setText] = useState("");
  const [role, setRole] = useState<Role>("member");
  const [error, setError] = useState("");
  const [failed, setFailed] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const { emails, bad } = parseEmails(text);
  const on = new Set(team.data?.members.map((m) => m.email.toLowerCase()));

  function review() {
    if (bad.length) return setError(`${bad.join(", ")} ${bad.length === 1 ? "isn't an email" : "aren't emails"}.`);
    const already = emails.filter((e) => on.has(e));
    if (already.length) return setError(`${already.join(", ")} ${already.length === 1 ? "is" : "are"} already on the team.`);
    setFailed({});
    go("review");
  }

  async function send() {
    setBusy(true);
    const left: Record<string, string> = {};
    const gone: string[] = [];
    for (const e of emails) {
      const r = await rpcWrite(sb, "invite_member", { p_ws: workspace.id, p_email: e, p_role: role });
      if (r.ok) gone.push(e);
      else left[e] = r.message;
    }
    setBusy(false);
    setSent((s) => [...s, ...gone]);
    setFailed(left);
    setText(Object.keys(left).join("\n"));
    if (gone.length) announceChange();
    if (!Object.keys(left).length) go("done");
  }

  const step = query.get("step");
  if (step === "done" && sent.length)
    return (
      <SetupDone id="team" title={`${many(sent.length)} sent`} lead="They join when they sign in with that email." scene="team" open={{ label: "Open Team", href: "/settings/team" }}>
        <ul className="card" aria-label="Invited">
          {sent.map((e) => (
            <li key={e} className="flex min-h-11 items-center gap-3 border-b border-line px-4 py-2 text-[15px] leading-5 last:border-b-0">
              <Check size={16} className="shrink-0 text-brand" />
              <span className="min-w-0 wrap-anywhere">{e}</span>
            </li>
          ))}
        </ul>
      </SetupDone>
    );

  if (step === "review" && emails.length)
    return (
      <Setup title={`Send ${many(emails.length)}?`} lead={`Each person joins ${workspace.name} as ${role === "admin" ? "an admin" : "a member"}.`} step={2} of={2} scene="team" level={Math.min(1, emails.length / 3)} onBack={() => go("people")} next={{ label: `Send ${many(emails.length)}`, run: () => void send(), busy }}>
        <ul className="card" aria-label="To invite">
          {emails.map((e) => (
            <li key={e} className="flex min-h-11 items-center gap-3 border-b border-line py-1.5 pr-1.5 pl-4 last:border-b-0">
              <Mail size={16} className="text-muted" />
              <span className="min-w-0 flex-1 text-[15px] leading-5 wrap-anywhere">
                {e}
                {failed[e] ? <span className="block text-[14px] text-danger">{failed[e]}</span> : null}
              </span>
              <IconButton label={`Leave out ${e}`} align="end" type="button" disabled={busy} onClick={() => (emails.length === 1 ? go("people") : setText(emails.filter((x) => x !== e).join("\n")))}>
                <X size={16} />
              </IconButton>
            </li>
          ))}
        </ul>
      </Setup>
    );

  return (
    <Setup title="Invite your team" lead="They get an email with a link to sign in." step={1} of={2} scene="team" level={emails.length ? Math.min(1, emails.length / 3) : null} next={{ label: "Review", run: review, disabled: !text.trim() }}>
      <div className="space-y-5">
        <Field label="Emails, one per line" error={error}>
          <TextArea
            autoFocus
            rows={4}
            aria-label="Emails, one per line"
            aria-invalid={error ? true : undefined}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
            placeholder={"maria@example.com\nsam@example.com"}
          />
        </Field>
        <div>
          <Segmented label="Role" value={role} options={ROLES} onChange={setRole} />
          <p className="mt-2 text-[14px] leading-5 text-muted">{ROLES.find((r) => r.value === role)!.text}</p>
        </div>
      </div>
    </Setup>
  );
}
