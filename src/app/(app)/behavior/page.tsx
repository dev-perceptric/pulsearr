import type { Metadata } from "next";
import { BehaviorScreen } from "./BehaviorScreen";

export const metadata: Metadata = { title: "Behavior" };

export default function BehaviorPage() {
  return <BehaviorScreen />;
}
