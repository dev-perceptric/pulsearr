import { SetupGate } from "@/components/Setup";

export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return <SetupGate>{children}</SetupGate>;
}
