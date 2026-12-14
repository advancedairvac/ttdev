import AccountRecoveryPage from "@/components/login/account-recovery-page";
import { RecoveryRequestForm } from "@/components/login/account-recovery-forms";

export const metadata = { title: "Forgot Password" };

export default function ForgotPasswordPage() {
  return (
    <AccountRecoveryPage title={metadata.title} heading="Forgot your password?"
      description="Enter your email address or username. We'll send a reset link to the email address on your account.">
      <RecoveryRequestForm kind="password" />
    </AccountRecoveryPage>
  );
}
