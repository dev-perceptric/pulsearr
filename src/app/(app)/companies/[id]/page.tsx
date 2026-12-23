import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompanyScreen } from "./CompanyScreen";

export const metadata: Metadata = { title: "Company" };

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  return <CompanyScreen key={id} id={id} />;
}
