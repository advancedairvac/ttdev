import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { redirect } from "next/navigation";

import ReportingEditor from "@/components/settings/reporting-editor";
import SettingsSubpage from "@/components/settings/settings-subpage";
import PageTagline from "@/components/ui/page-tagline";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toReportCard } from "@/lib/scheduled-reports";

export const metadata = { title: "Reporting" };

export default async function Page() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (!canManageWorkspace(user)) redirect("/dashboard/settings");

  const reports = await prisma.scheduledReport.findMany({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    include: {
      customRecipients: true,
      recipients: {
        where: { user: { status: "ACTIVE", role: "ADMIN", email: { not: null } } },
        select: { user: { select: { name: true, email: true } } },
      },
    },
  });

  return (
    <>
      <SettingsSubpage title={metadata.title} />
      <ReportingEditor reports={reports.map(toReportCard)} />
      <PageTagline>Make haste slowly.</PageTagline>
    </>
  );
}
