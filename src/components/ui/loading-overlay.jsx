"use client";

import { createPortal } from "react-dom";

import { PageLoadingDiamond } from "@/components/ui/diamond-progress";

export default function LoadingOverlay({ label }) {
  if (typeof document === "undefined") return null;
  return createPortal(<PageLoadingDiamond label={label} />, document.body);
}
