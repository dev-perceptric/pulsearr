import type { Metadata } from "next";
import { GoalSetup } from "./GoalSetup";

export const metadata: Metadata = { title: "Set a goal" };

export default function GoalSetupPage() {
  return <GoalSetup />;
}
