import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { notFound, redirect } from "next/navigation";

import TechnicianForm from "@/components/dashboard/technician-form";
import TechnicianRecoveryForm from "@/components/settings/technician-recovery-form";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getAuthenticatedUser } from "@/lib/auth";
import { compareDepartments } from "@/lib/department-order.mjs";
import { prisma } from "@/lib/prisma";

import { sendAdminInvite, sendTechnicianRecovery, updateTechnician } from "./actions";

export const metadata = { title: "Edit Technician" };

export default async function EditTechnicianPage({ params }) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (!canManageWorkspace(user)) redirect("/dashboard/settings");

  const { id } = await params;
  const [account, departments] = await Promise.all([
    prisma.user.findUnique({
      where: { id, role: { in: ["TECHNICIAN", "ADMIN"] } },
      select: { name: true, email: true, title: true, username: true, status: true, role: true, departmentId: true, passwordHash: true },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!account) notFound();
  const { passwordHash, ...technician } = account;

  return (
    <div className="pb-8">
      <Breadcrumbs items={[
        { label: "Tech Tracker", href: "/dashboard" },
        { label: "Settings", href: "/dashboard/settings" },
        { label: "User Management", href: "/dashboard/settings/user-management" },
      ]} currentPage={technician.name} />
      <h1 className="sr-only">{metadata.title}</h1>
      <div className="[--page-content-width:700px] viewport-centered">
        <TechnicianForm
          initialValues={technician}
          departments={departments.toSorted(compareDepartments)}
          canManageAccount
          onSubmit={updateTechnician.bind(null, id)}
          submitLabel="Update"
          pendingLabel="Updating…"
        />
        {technician.role === "ADMIN" && technician.status === "INVITED" && technician.email && !passwordHash && (
          <TechnicianRecoveryForm sendRecovery={sendAdminInvite.bind(null, id)} label="Send Invite" />
        )}
        {technician.role === "ADMIN" && technician.status === "ACTIVE" && technician.email && passwordHash && (
          <TechnicianRecoveryForm sendRecovery={sendTechnicianRecovery.bind(null, id)} />
        )}
      </div>
    </div>
  );
}
