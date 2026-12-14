import AccountRecoveryPage from "@/components/login/account-recovery-page";
import { RecoveryRequestForm } from "@/components/login/account-recovery-forms";

export const metadata = { title: "Forgot Username" };

export default function ForgotUsernamePage() {
  return (
    <AccountRecoveryPage title={metadata.title} heading="Forgot your username?"
      description="Enter your registered email address to receive your Tech Tracker sign-in details.">
      <RecoveryRequestForm kind="username" />
    </AccountRecoveryPage>
  );
}
