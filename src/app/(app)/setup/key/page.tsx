import type { Metadata } from "next";
import { KeySetup } from "./KeySetup";

export const metadata: Metadata = { title: "Use a restricted key" };

export default function KeySetupPage() {
  return <KeySetup />;
}
