import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

// Served from our own domain with the page, so text never waits on Google. globals.css reads the variables.
const nunito = Nunito({ subsets: ["latin"], display: "swap", variable: "--font-nunito" });

export const metadata: Metadata = {
  title: { default: "PulseARR", template: "%s | PulseARR" },
  description: "Revenue you can trust.",
  applicationName: "PulseARR",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full ${nunito.variable}`}>
      <body className="min-h-full font-sans antialiased">{children}</body>
    </html>
  );
}
