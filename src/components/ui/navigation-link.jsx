"use client";

import Link, { useLinkStatus } from "next/link";

import LoadingOverlay from "@/components/ui/loading-overlay";

function LinkProgress() {
  const { pending } = useLinkStatus();
  return pending ? <LoadingOverlay /> : null;
}

export default function NavigationLink({ children, ...props }) {
  return (
    <Link {...props}>
      {children}
      <LinkProgress />
    </Link>
  );
}
