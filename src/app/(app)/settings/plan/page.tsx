import type { Metadata } from "next";
import { PlanSettings } from "./PlanSettings";

export const metadata: Metadata = { title: "Plan" };

export default function PlanPage() {
  return <PlanSettings />;
}
