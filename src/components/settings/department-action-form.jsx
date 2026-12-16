"use client";

import LoadingOverlay from "@/components/ui/loading-overlay";
import { useActionState } from "react";

export default function DepartmentActionForm({ action, children, label, destructive = false }) {
  const [result, submit, pending] = useActionState(action, {});
  const buttonClass = destructive
    ? "border-red-700 bg-red-700 hover:bg-red-800"
    : "border-black bg-black hover:bg-neutral-800";

  return (
    <form action={submit} className="space-y-2">
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        {children}
        <button
          type="submit"
          className={`min-h-11 shrink-0 border px-4 text-xs font-semibold uppercase text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black disabled:opacity-60 ${buttonClass}`}
        >
          {pending && <LoadingOverlay label="Saving department" />}{pending ? "Working…" : label}
        </button>
      </fieldset>
      {result.error && <p role="alert" className="text-sm text-red-700">{result.error}</p>}
      {result.success && <p role="status" className="text-sm text-green-700">{result.success}</p>}
    </form>
  );
}
