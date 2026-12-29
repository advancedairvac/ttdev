"use server";

import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";
import { readTechnicianFields } from "@/lib/technician-fields";

export async function addTechnician(_state, formData) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (!canManageWorkspace(user)) return { error: "Only an Admin or Developer can add technicians." };
  const { values, errors } = readTechnicianFields(formData, { requireEmail: false });
  const departmentId = formData.get("departmentId");
  const assignedDepartmentId = typeof departmentId === "string" && departmentId !== "unassigned" ? departmentId : null;
  if (Object.keys(errors).length) return { errors };

  try {
    await prisma.user.create({
      data: { name: values.name, title: values.title || null, departmentId: assignedDepartmentId, role: "TECHNICIAN", status: "ACTIVE" },
      select: { id: true },
    });
  } catch (error) {
    if (error?.code === "P2003") return { errors: { departmentId: "Choose an available department." } };
    recordServerError("/dashboard/technicians/new", "Technician could not be added");
    return { error: "Unable to add this technician. Try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/trend");
  revalidatePath("/dashboard/settings/user-management");
  return { success: "Technician added." };
}
