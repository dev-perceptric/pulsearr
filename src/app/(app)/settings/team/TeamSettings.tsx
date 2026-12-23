"use client";

import { useRouter } from "next/navigation";
import { Link } from "@/components/AppLink";
import { useShell } from "@/components/AppShell";
import { askConfirm } from "@/components/Dialogs";
import { Figure } from "@/components/Figure";
import { LogOut, Mail, Refresh, Trash, UserPlus, Users, X } from "@/components/Icons";
import { rpcWrite } from "@/components/rpcWrite";
import { Select } from "@/components/Select";
import { ROLES, RoleTag } from "@/components/roles";
import { ART, SettingsSection, SettingsTop } from "@/components/SettingsSection";
import { canEditRole, canInvite, memberAction, parseTeam, type Member } from "@/components/shellState";
import { notify } from "@/components/Undo";
import { Avatar, Badge, Button, buttonClass, clearScreens, Email, Empty, ErrorNote, IconButton, Loading, Td, Th, useLoad } from "@/components/ui";
import { fmtDate, fmtNum } from "@/lib/format";
import { retryResult } from "@/lib/retry";

const ROLE_OPTIONS = (["member", "admin"] as const).map((value) => {
  const { label, Icon } = ROLES[value];
  return { value, label, icon: <Icon /> };
});

export function TeamSettings() {
  const { sb, user, workspace, refreshBoot } = useShell();
  const router = useRouter();
  const me = { id: user.id, role: workspace.role };
  const admin = canInvite(workspace.role);
  const { data, error, reload, set } = useLoad(
    async () => {
      const r = await retryResult(() => sb.rpc("team", { p_ws: workspace.id }));
      if (r.error) throw r.error;
      return parseTeam(r.data);
    },
    workspace.id,
    `team:${workspace.id}`,
  );

  async function changeRole(m: Member, role: "admin" | "member") {
    set((t) => (t ? { ...t, members: t.members.map((x) => (x.user_id === m.user_id ? { ...x, role } : x)) } : t));
    const r = await rpcWrite(sb, "set_member_role", { p_ws: workspace.id, p_user: m.user_id, p_role: role });
    if (!r.ok) {
      reload();
      notify(r.hiccup ? "Couldn't change the role." : r.message, r.hiccup ? { label: "Retry", run: () => void changeRole(m, role) } : undefined);
    }
  }

  async function removeMember(m: Member) {
    const r = await rpcWrite(sb, "remove_member", { p_ws: workspace.id, p_user: m.user_id });
    if (!r.ok) return notify(r.hiccup ? "Couldn't remove them." : r.message, r.hiccup ? { label: "Retry", run: () => void removeMember(m) } : undefined);
    reload();
    notify(`${m.email} removed`);
  }

  async function leave() {
    const r = await rpcWrite(sb, "remove_member", { p_ws: workspace.id, p_user: user.id });
    if (!r.ok) return notify(r.hiccup ? "Couldn't leave the workspace." : r.message, r.hiccup ? { label: "Retry", run: () => void leave() } : undefined);
    clearScreens();
    await refreshBoot().catch(() => {});
    router.push("/overview");
    notify(`You left ${workspace.name}`);
  }

  async function cancelInvite(id: string, email: string) {
    const r = await rpcWrite(sb, "cancel_invite", { p_invite: id });
    if (!r.ok) return notify(r.hiccup ? "Couldn't cancel the invite." : r.message, r.hiccup ? { label: "Retry", run: () => void cancelInvite(id, email) } : undefined);
    reload();
    notify(`Invite to ${email} canceled`);
  }

  if (!data) {
    return error ? (
      <div className="space-y-3">
        <ErrorNote message={error} />
        <Button variant="secondary" onClick={reload}>
          <Refresh size={16} />
          Retry
        </Button>
      </div>
    ) : (
      <Loading />
    );
  }

  const people = data.members.length;
  const waiting = data.invites.length;
  return (
    <>
      {people > 1 || waiting || !admin ? (
        <SettingsTop
          title={people === 1 ? "1 person" : `${fmtNum(people)} people`}
          line={admin && waiting ? (waiting === 1 ? "1 invite waiting" : `${fmtNum(waiting)} invites waiting`) : `On ${workspace.name}`}
          art={<Figure kind="hub" className={ART} />}
        />
      ) : null}
      <SettingsSection
        icon={Users}
        title="Members"
        sub="Who can open this workspace"
      >
        <div className="card">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr>
                <Th>Email</Th>
                <Th className="w-40 sm:w-44">Role</Th>
                <Th className="w-14">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.members.map((m) => {
                const act = memberAction(me, m);
                return (
                  <tr key={m.user_id} className="row-hover">
                    <Td>
                      <span className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="max-sm:hidden">
                          <Avatar label={m.email} size={28} />
                        </span>
                        <span className="min-w-0 wrap-anywhere"><Email>{m.email}</Email></span>
                        {m.user_id === user.id ? <Badge>You</Badge> : null}
                      </span>
                    </Td>
                    <Td>
                      {m.role === "owner" ? (
                        <RoleTag role="owner" />
                      ) : canEditRole(me, m) ? (
                        <Select ariaLabel={`Role for ${m.email}`} value={m.role as "admin" | "member"} options={ROLE_OPTIONS} onChange={(r) => void changeRole(m, r)} />
                      ) : (
                        <RoleTag role={m.role} />
                      )}
                    </Td>
                    <Td className="text-right">
                      {act === "remove" ? (
                        <IconButton
                          label="Remove from team"
                          align="end"
                          onClick={async () => {
                            if (await askConfirm(`Remove ${m.email}?`, { body: `They lose access to ${workspace.name}.`, ok: "Remove", danger: true })) await removeMember(m);
                          }}
                        >
                          <Trash size={16} />
                        </IconButton>
                      ) : act === "leave" ? (
                        <IconButton
                          label="Leave workspace"
                          align="end"
                          onClick={async () => {
                            if (await askConfirm(`Leave ${workspace.name}?`, { body: "You'll need a new invite to come back.", ok: "Leave", danger: true })) await leave();
                          }}
                        >
                          <LogOut size={16} />
                        </IconButton>
                      ) : null}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SettingsSection>

      {admin ? (
        <SettingsSection
          icon={Mail}
          title="Invites"
          sub="They join when they sign in with that email"
          action={
            data.invites.length || data.members.length > 1 ? (
              <Link href="/setup/team" className={buttonClass()}>
                <UserPlus size={16} />
                Invite people
              </Link>
            ) : undefined
          }
        >
          {data.invites.length ? (
            <ul className="card" aria-label="Invites">
              {data.invites.map((i) => (
                <li key={i.id} className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 border-b border-line py-1 pr-2 pl-4 last:border-b-0 md:pr-3 md:pl-5">
                  <Mail className="text-muted" />
                  <span className="min-w-0 flex-1 text-body wrap-anywhere"><Email>{i.email}</Email></span>
                  <RoleTag role={i.role} className="text-muted" />
                  <span className="text-muted tabular-nums">{fmtDate(i.created_at)}</span>
                  <IconButton
                    label="Cancel invite"
                    align="end"
                    onClick={async () => {
                      if (await askConfirm(`Remove the invite to ${i.email}?`, { body: "They won't join when they sign in.", ok: "Remove invite", danger: true })) await cancelInvite(i.id, i.email);
                    }}
                  >
                    <X size={16} />
                  </IconButton>
                </li>
              ))}
            </ul>
          ) : data.members.length > 1 ? null : (
            <div className="card">
              <Empty
                compact
                scene="team"
                title="Only you so far"
                action={
                  <Link href="/setup/team" className={buttonClass()}>
                    <UserPlus size={16} />
                    Invite people
                  </Link>
                }
              >
                Everyone you invite sees the same numbers.
              </Empty>
            </div>
          )}
        </SettingsSection>
      ) : null}
    </>
  );
}
