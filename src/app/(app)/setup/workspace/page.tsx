import type { Metadata } from "next";
import { NameSetup } from "./NameSetup";

export const metadata: Metadata = { title: "Name your workspace" };

export default function NameSetupPage() {
  return <NameSetup />;
}
