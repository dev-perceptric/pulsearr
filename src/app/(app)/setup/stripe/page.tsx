import type { Metadata } from "next";
import { StripeSetup } from "./StripeSetup";

export const metadata: Metadata = { title: "Connect Stripe" };

export default function StripeSetupPage() {
  return <StripeSetup />;
}
