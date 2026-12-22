import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MomentScreen } from "./MomentScreen";

export const metadata: Metadata = { title: "Feed" };

export default async function MomentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  return <MomentScreen key={id} id={id} />;
}
