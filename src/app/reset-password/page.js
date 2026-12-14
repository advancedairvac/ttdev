import Link from "next/link";

import AccountRecoveryPage from "@/components/login/account-recovery-page";
import { ResetPasswordForm } from "@/components/login/account-recovery-forms";
import { isValidAccountLink } from "@/lib/account-recovery";
import { recordServerError } from "@/lib/server-diagnostics";

export const metadata = { title: "Reset Password", referrer: "no-referrer", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }) {
  const { token } = await searchParams;
  const valid = await isValidAccountLink(token, "password").catch(() => {
    recordServerError("/reset-password", "Password reset link could not be validated.");
    return false;
  });

  return (
    <AccountRecoveryPage title={metadata.title}
      heading={valid ? "Choose a new password" : "Reset link unavailable"}
      description={valid ? "Enter and confirm a new password of at least 12 characters."
        : "This link is invalid, expired, or already used. Request a new link to continue."}>
      {valid ? <ResetPasswordForm token={token} /> : (
        <Link href="/forgot-password" className="mt-4 flex min-h-[38px] items-center justify-center bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800">
          Request a New Reset Link
        </Link>
      )}
    </AccountRecoveryPage>
  );
}
