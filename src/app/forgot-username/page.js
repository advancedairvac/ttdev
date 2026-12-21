import AccountRecoveryPage from "@/components/login/account-recovery-page";
import { RecoveryRequestForm } from "@/components/login/account-recovery-forms";

export const metadata = { title: "Forgot Username or Password" };

export default function ForgotUsernamePage() {
  return (
    <AccountRecoveryPage title={metadata.title} heading="Forgot your username or password?">
      <RecoveryRequestForm kind="username" />
    </AccountRecoveryPage>
  );
}
