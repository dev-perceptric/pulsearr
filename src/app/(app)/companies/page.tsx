import type { Metadata } from "next";
import { CompaniesScreen } from "./CompaniesScreen";

export const metadata: Metadata = { title: "Companies" };

export default function CompaniesPage() {
  return <CompaniesScreen />;
}
