"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";

import { acceptTechnicianInvite, requestAccountRecovery, resetPassword } from "@/app/forgot-password/actions";
import Input from "@/components/ui/input";

const field = "!min-h-[42px] !border-black !px-3 !py-2 placeholder:text-black";
const button = "mt-4 flex min-h-[38px] w-full items-center justify-center border border-black bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60";

export function RecoveryRequestForm({ kind }) {
  const [state, action, pending] = useActionState(requestAccountRecovery.bind(null, kind), {});
  const label = kind === "username" ? "Email address" : "Email address or username";

  if (state.success) return <p role="status" className="mt-6 text-sm leading-6 text-neutral-700">{state.success}</p>;

  return (
    <form action={action} className="mt-6 flex w-full flex-col gap-[7px]">
      <Input variant="plain" name="identifier" type={kind === "username" ? "email" : "text"}
        aria-label={label} placeholder={label.toLowerCase()} autoComplete={kind === "username" ? "email" : "username"}
        required maxLength={254} defaultValue={state.identifier ?? ""} className={field} />
      {state.error && <p role="alert" className="text-sm leading-6 text-red-700">{state.error}</p>}
      <button type="submit" disabled={pending} className={button}>
        {pending ? "Sending…" : "Send"}
      </button>
    </form>
  );
}

export function ResetPasswordForm({ token, invite = false, credentials = false, initialUsername = "" }) {
  const [state, action, pending] = useActionState(invite ? acceptTechnicianInvite : resetPassword, {});
  useEffect(() => {
    if (state.debug) console.error("[account-recovery] Reset submit diagnostic", state.debug);
  }, [state.debug]);
  if (state.success) return (
    <div className="mt-6">
      <p role="status" className="text-sm text-neutral-700">{invite ? "Your admin account is ready. Log in with your email and password." : credentials ? "Your username and password have been updated. You can now log in." : "Your password has been updated. You can now log in."}</p>
      <Link href="/login" className={button}>Return to Login</Link>
    </div>
  );

  return (
    <form action={action} className="mt-6 flex w-full flex-col gap-[7px]">
      <input type="hidden" name="token" value={token} />
      {credentials && <input type="hidden" name="credentials" value="true" />}
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {credentials && <Input variant="plain" name="username" aria-label="Username" placeholder="username" autoComplete="username" defaultValue={initialUsername} maxLength={100} className={field} />}
      <Input variant="plain" name="password" type="password" aria-label="New password"
        placeholder="new password" autoComplete="new-password" required minLength={4} maxLength={72} className={field} />
      <Input variant="plain" name="confirmPassword" type="password" aria-label="Confirm new password"
        placeholder="confirm new password" autoComplete="new-password" required minLength={4} maxLength={72} className={field} />
      <button type="submit" disabled={pending} className={button}>{pending ? "Saving…" : invite ? "Activate Account" : "Update Password"}</button>
    </form>
  );
}

export function ResetLinkDiagnostic({ reason }) {
  useEffect(() => {
    console.error("[account-recovery] Link validation diagnostic", reason);
  }, [reason]);
  return null;
}
