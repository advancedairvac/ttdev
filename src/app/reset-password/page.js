import Link from "next/link";

import AccountRecoveryPage from "@/components/login/account-recovery-page";
import { ResetPasswordForm } from "@/components/login/account-recovery-forms";
import { isValidAccountLink, recoveryUsername } from "@/lib/account-recovery";
import { recordServerError } from "@/lib/server-diagnostics";

export const metadata = { title: "Reset Password", referrer: "no-referrer", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }) {
  const { token } = await searchParams;
  const credentials = await isValidAccountLink(token, "credentials").catch(() => false);
  const passwordLink = credentials ? false : await isValidAccountLink(token, "password").catch(() => false);
  const valid = credentials || passwordLink;
  const username = credentials ? await recoveryUsername(token).catch(() => null) : null;

  return (
    <AccountRecoveryPage title={metadata.title}
      heading={valid ? "Choose a new password" : "Reset link unavailable"}
      description={valid ? "Review your username and enter a new password of at least 4 characters."
        : "This link is invalid, expired, or already used. Request a new link to continue."}>
      {valid ? <ResetPasswordForm token={token} credentials={credentials} initialUsername={username} /> : (
        <Link href="/forgot-password" className="mt-4 flex min-h-[38px] items-center justify-center bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800">
          Request a New Reset Link
        </Link>
      )}
    </AccountRecoveryPage>
  );
}
