import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VisitorScreen } from "./VisitorScreen";

export const metadata: Metadata = { title: "Visitor" };

export default async function VisitorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  return <VisitorScreen key={id} id={id} />;
}
