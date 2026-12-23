"use client";

import { useState } from "react";
import { useShell } from "@/components/AppShell";
import { Figure } from "@/components/Figure";
import { LogOut } from "@/components/Icons";
import { Loader } from "@/components/Loader";
import { ART, SettingsSection, SettingsTop } from "@/components/SettingsSection";
import { Button, Email } from "@/components/ui";

export function AccountSettings() {
  const { user, signOut } = useShell();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <SettingsTop title={<Email>{user.email ?? ""}</Email>} line="The address you sign in with" art={<Figure kind="padlock" className={ART} />} />
      <SettingsSection
        icon={LogOut}
        title="Sign out"
        sub="Ends your session on this browser"
        action={
          <Button
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await signOut();
            }}
          >
            {busy ? <Loader size={4} /> : <LogOut size={16} />}
            Sign out
          </Button>
        }
      />
    </>
  );
}
