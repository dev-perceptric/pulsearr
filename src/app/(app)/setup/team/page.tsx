import type { Metadata } from "next";
import { TeamSetup } from "./TeamSetup";

export const metadata: Metadata = { title: "Invite your team" };

export default function TeamSetupPage() {
  return <TeamSetup />;
}
