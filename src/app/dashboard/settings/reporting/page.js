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
  if (user.role !== "ADMIN") redirect("/dashboard/settings");

  const [recipients, reports] = await Promise.all([
    prisma.user.findMany({
      where: { status: "ACTIVE", role: { in: ["ADMIN", "TECHNICIAN"] } },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.scheduledReport.findMany({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: { recipients: true, customRecipients: true },
    }),
  ]);

  return (
    <>
      <SettingsSubpage title={metadata.title} />
      <ReportingEditor reports={reports.map(toReportCard)} recipients={recipients} timezones={["UTC", ...Intl.supportedValuesOf("timeZone")]} />
      <PageTagline>Make haste slowly.</PageTagline>
    </>
  );
}
