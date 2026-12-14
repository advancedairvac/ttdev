"use client";

import { useActionState } from "react";

export default function TechnicianRecoveryForm({ sendRecovery, canRecover }) {
  const [state, action, pending] = useActionState(sendRecovery, {});

  return (
    <form action={action} className="mt-2">
      <button type="submit" disabled={pending || !canRecover}
        className="h-12 w-full cursor-pointer border border-black bg-white px-4 text-xs font-semibold uppercase tracking-wide text-black hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 lg:text-sm">
        {pending ? "Sending…" : "Reset User/Pass"}
      </button>
      {!canRecover && <p className="mt-2 text-sm text-neutral-600">Recovery is available for active accounts with a password.</p>}
      {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
      {state.success && <p role="status" className="mt-2 text-sm text-green-700">{state.success}</p>}
    </form>
  );
}
