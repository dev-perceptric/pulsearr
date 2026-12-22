"use client";

import { Link } from "@/components/AppLink";
import { buttonClass, Empty } from "@/components/ui";

// An address that goes nowhere, inside the app's frame.

export default function NotFound() {
  return (
    <Empty
      scene="search"
      title="This page doesn’t exist"
      action={
        <Link href="/overview" className={buttonClass()}>
          Open Overview
        </Link>
      }
    />
  );
}
