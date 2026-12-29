import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { redirect } from "next/navigation";

import ReportReviewFilter from "@/components/settings/report-review-filter";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Review Report" };

export default async function ReviewReportPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (!canManageWorkspace(user)) redirect("/dashboard/settings");
  const technicians = await prisma.user.findMany({
    where: { role: "TECHNICIAN", status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, department: { select: { id: true, name: true } } },
  });

  return <ReportReviewFilter technicians={technicians} />;
}
