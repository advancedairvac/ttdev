import { notFound, redirect } from "next/navigation";

import TechnicianForm from "@/components/dashboard/technician-form";
import TechnicianRecoveryForm from "@/components/settings/technician-recovery-form";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { sendTechnicianRecovery, updateTechnician } from "./actions";

export const metadata = { title: "Edit Technician" };

export default async function EditTechnicianPage({ params }) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  const canManageAccount = user.role === "ADMIN";

  const { id } = await params;
  const [account, departments] = await Promise.all([
    prisma.user.findUnique({
      where: { id, role: { in: canManageAccount ? ["TECHNICIAN", "ADMIN"] : ["TECHNICIAN"] } },
      select: { name: true, email: true, title: true, username: true, status: true, role: true, departmentId: true, passwordHash: true },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!account) notFound();
  const { passwordHash, ...technician } = account;

  return (
    <div className="pb-8">
      <Breadcrumbs items={[{ label: "Tech Tracker", href: "/dashboard" }]} currentPage={metadata.title} />
      <h1 className="sr-only">{metadata.title}</h1>
      <div className="max-w-[700px] lg:mx-auto">
        <TechnicianForm
          initialValues={technician}
          departments={departments}
          canManageAccount={canManageAccount}
          onSubmit={updateTechnician.bind(null, id)}
          submitLabel="Update"
          pendingLabel="Updating…"
        />
        {canManageAccount && (
          <TechnicianRecoveryForm
            sendRecovery={sendTechnicianRecovery.bind(null, id)}
            canRecover={technician.status === "ACTIVE" && Boolean(passwordHash)}
          />
        )}
      </div>
    </div>
  );
}
