import type { Metadata } from "next";
import { RevenueScreen } from "./RevenueScreen";

export const metadata: Metadata = { title: "Revenue" };

export default function RevenuePage() {
  return <RevenueScreen />;
}
