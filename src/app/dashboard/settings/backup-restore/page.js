import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { redirect } from "next/navigation";

import BackupTools from "@/components/settings/backup-tools";
import SettingsSubpage from "@/components/settings/settings-subpage";
import PageTagline from "@/components/ui/page-tagline";
import { getAuthenticatedUser } from "@/lib/auth";

export const metadata = { title: "Backup and Restore" };

export default async function BackupRestorePage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (!canManageWorkspace(user)) redirect("/dashboard/settings");

  return (
    <>
      <SettingsSubpage title={metadata.title} />
      <BackupTools />
      <PageTagline>Iron sharpens iron, as one man sharpens another.</PageTagline>
    </>
  );
}
