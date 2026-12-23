import { Crown, Shield, UserIcon } from "@/components/Icons";
import type { Role } from "@/components/shellState";

/** A role's name and icon, the same everywhere. */
export const ROLES: Record<Role, { label: string; Icon: typeof Crown }> = {
  owner: { label: "Owner", Icon: Crown },
  admin: { label: "Admin", Icon: Shield },
  member: { label: "Member", Icon: UserIcon },
};

export function RoleTag({ role, className = "" }: { role: Role; className?: string }) {
  const { label, Icon } = ROLES[role];
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Icon className="text-muted" />
      {label}
    </span>
  );
}
