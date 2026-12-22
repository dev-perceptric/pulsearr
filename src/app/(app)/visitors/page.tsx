import type { Metadata } from "next";
import { VisitorsScreen } from "./VisitorsScreen";

export const metadata: Metadata = { title: "Visitors" };

export default function VisitorsPage() {
  return <VisitorsScreen />;
}
