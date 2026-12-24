import type { Metadata } from "next";
import { CohortsScreen } from "./CohortsScreen";

export const metadata: Metadata = { title: "Cohorts" };

export default function CohortsPage() {
  return <CohortsScreen />;
}
