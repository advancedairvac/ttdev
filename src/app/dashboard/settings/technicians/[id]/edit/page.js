import { notFound, redirect } from "next/navigation";

import TechnicianForm from "@/components/dashboard/technician-form";
import SettingsSubpage from "@/components/settings/settings-subpage";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { updateTechnician } from "./actions";

export const metadata = { title: "Edit Technician" };

export default async function EditTechnicianPage({ params }) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  const canManageAccount = user.role === "ADMIN";

  const { id } = await params;
  const [technician, departments] = await Promise.all([
    prisma.user.findUnique({
      where: { id, role: { in: canManageAccount ? ["TECHNICIAN", "ADMIN"] : ["TECHNICIAN"] } },
      select: { name: true, email: true, title: true, username: true, status: true, role: true, departmentId: true },
    }),
    prisma.department.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!technician) notFound();

  return (
    <div className="pb-8">
      <SettingsSubpage
        title={technician.role === "ADMIN" ? "Edit Admin" : metadata.title}
        parent={{ label: "Technicians", href: "/dashboard/settings/technicians" }}
      />
      <div className="max-w-[700px]">
        <TechnicianForm
          initialValues={technician}
          departments={departments}
          canManageAccount={canManageAccount}
          onSubmit={updateTechnician.bind(null, id)}
          submitLabel="Update"
          pendingLabel="Updating…"
        />
        {canManageAccount && (
          <button
            type="button"
            disabled
            className="mt-2 h-12 w-full cursor-not-allowed border border-black bg-white px-4 text-xs font-semibold uppercase tracking-wide text-black opacity-50 lg:text-sm"
          >
            Reset User/Pass
          </button>
        )}
      </div>
    </div>
  );
}
