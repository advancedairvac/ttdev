import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth";
import { compareDepartments } from "@/lib/department-order.mjs";
import { prisma } from "@/lib/prisma";
import TechnicianForm from "@/components/dashboard/technician-form";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import PageTagline from "@/components/ui/page-tagline";

import { addTechnician } from "./actions";

export const metadata = { title: "New Technician" };

export default async function NewTechnicianPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (!canManageWorkspace(user)) redirect("/dashboard");
  const departments = await prisma.department.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });

  return (
    <>
      <Breadcrumbs
        items={[{ label: "Tech Tracker", href: "/dashboard" }]}
        currentPage="New Technician"
      />

      <h1 className="sr-only">New Technician</h1>
      <TechnicianForm onSubmit={addTechnician} departments={departments.toSorted(compareDepartments)} pendingLabel="Adding..." />
      <PageTagline>A cord of many strands is not quickly broken.</PageTagline>
    </>
  );
}
