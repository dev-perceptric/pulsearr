import type { Metadata } from "next";
import { SetupHome } from "./SetupHome";

export const metadata: Metadata = { title: "Setup" };

export default function SetupHomePage() {
  return <SetupHome />;
}
