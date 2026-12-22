import type { Metadata } from "next";
import { DemoShell } from "@/components/DemoShell";

// The public demo (docs/demo.md): the app's own screens on a made-up company, open to anyone. Out of search results,
// where its invented numbers could be taken for real ones.
export const metadata: Metadata = {
  title: { default: "Demo", template: "%s | PulseARR demo" },
  description: "A live demo of PulseARR with sample data.",
  robots: { index: false },
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <DemoShell>{children}</DemoShell>;
}
