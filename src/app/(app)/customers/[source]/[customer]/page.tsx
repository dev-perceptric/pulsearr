import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CustomerScreen } from "./CustomerScreen";

export const metadata: Metadata = { title: "Customer" };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function CustomerPage({ params }: { params: Promise<{ source: string; customer: string }> }) {
  const { source, customer } = await params;
  if (!UUID.test(source)) notFound();
  return <CustomerScreen source={source} id={decodeURIComponent(customer)} />;
}
