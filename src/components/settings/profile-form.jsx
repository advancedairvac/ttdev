"use client";

import LoadingOverlay from "@/components/ui/loading-overlay";
import Link from "@/components/ui/navigation-link";
import { useActionState } from "react";

import { sendProfileResetLink, updateProfile } from "@/app/dashboard/settings/profile/edit/actions";
import Input from "@/components/ui/input";

const fields = [
  { name: "name", label: "Name", maxLength: 100, autoComplete: "name", required: true },
  { name: "title", label: "Title", maxLength: 100, autoComplete: "organization-title" },
  { name: "email", label: "Email", maxLength: 254, type: "email", autoComplete: "email", required: true },
];

export default function ProfileForm({ initialValues }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  const [resetState, resetAction, resetPending] = useActionState(sendProfileResetLink, {});
  const values = state.values ?? initialValues;

  return (
    <form action={action} className="w-full [--page-content-width:700px] viewport-centered">
      <fieldset key={JSON.stringify(values)} disabled={pending} className="flex min-w-0 flex-col gap-[9px]">
        {fields.map((field) => (
          <Input key={field.name} {...field} defaultValue={values[field.name]} error={state.errors?.[field.name]} />
        ))}
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="cursor-pointer bg-black px-5 py-3 text-xs font-bold uppercase text-white disabled:opacity-50">
            {pending && <LoadingOverlay label="Saving profile" />}{pending ? "Saving…" : "Save changes"}
          </button>
          <Link href="/dashboard/settings" className="border border-black px-5 py-3 text-xs font-bold uppercase">Cancel</Link>
          <button type="submit" formAction={resetAction} disabled={pending || resetPending} className="border border-black px-5 py-3 text-xs font-bold uppercase disabled:opacity-50">
            {resetPending ? "Sending reset email…" : "Reset Username / Password"}
          </button>
          {resetState.error && <p role="alert" className="text-sm text-red-700">{resetState.error}</p>}
          {resetState.success && <p role="status" className="text-sm text-green-700">{resetState.success}</p>}
        </div>
      </fieldset>
    </form>
  );
}
