"use client";

import NextLink from "next/link";
import { useRouter as useNextRouter } from "next/navigation";
import { useMemo } from "react";
import { DEMO_BASE } from "@/lib/demo";
import { useShell } from "./AppShell";

// Links between the app's screens. The same screens run in the public demo, where every address starts with /demo, so
// screens link through here and write the plain address ("/visitors"). tests/ui-rules.test.ts keeps next/link out of them.

const useBase = () => (useShell().demo ? DEMO_BASE : "");

export function Link({ href, ...rest }: Omit<React.ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={useBase() + href} {...rest} />;
}

export function useRouter(): { push: (path: string) => void } {
  const base = useBase();
  const router = useNextRouter();
  return useMemo(() => ({ push: (path) => router.push(base + path) }), [base, router]);
}
