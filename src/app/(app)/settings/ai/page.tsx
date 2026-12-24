import type { Metadata } from "next";
import { connection } from "next/server";
import { appUrl } from "@/lib/env";
import { AiSettings } from "./AiSettings";

export const metadata: Metadata = { title: "AI apps settings" };

export default async function AiPage() {
  await connection();
  return <AiSettings address={`${appUrl()}/mcp`} />;
}
