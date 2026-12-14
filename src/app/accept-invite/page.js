import AccountRecoveryPage from "@/components/login/account-recovery-page";
import { ResetPasswordForm } from "@/components/login/account-recovery-forms";
import { isValidAccountLink } from "@/lib/account-recovery";
import { recordServerError } from "@/lib/server-diagnostics";

export const metadata = { title: "Accept Invitation", referrer: "no-referrer", robots: { index: false } };

export default async function AcceptInvitePage({ searchParams }) {
  const { token } = await searchParams;
  const valid = await isValidAccountLink(token, "invite").catch(() => {
    recordServerError("/accept-invite", "Technician invitation could not be validated.");
    return false;
  });
  return (
    <AccountRecoveryPage title={metadata.title}
      heading={valid ? "Set up your technician account" : "Invitation unavailable"}
      description={valid ? "Choose a password of at least 12 characters. Use your email address to log in."
        : "This invitation is invalid, expired, or already used. Ask the person who invited you to send a new invitation."}>
      {valid && <ResetPasswordForm token={token} invite />}
    </AccountRecoveryPage>
  );
}
