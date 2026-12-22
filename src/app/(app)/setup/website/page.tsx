import type { Metadata } from "next";
import { WebsiteSetup } from "./WebsiteSetup";

export const metadata: Metadata = { title: "Add your website" };

export default function WebsiteSetupPage() {
  return <WebsiteSetup />;
}
