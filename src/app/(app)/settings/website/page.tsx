import type { Metadata } from "next";
import { WebsiteSettings } from "./WebsiteSettings";

export const metadata: Metadata = { title: "Website" };

export default function WebsitePage() {
  return <WebsiteSettings />;
}
