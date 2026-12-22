"use client";

import Link from "next/link";
import { buttonClass, Empty } from "@/components/ui";

// An address that goes nowhere.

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
