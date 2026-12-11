"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";

async function requireUser() {
  if (!(await getAuthenticatedUser())) redirect("/login");
}

function parseName(formData) {
  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (!name || name.length > 80) return null;
  return { name, nameKey: name.toLowerCase() };
}

function refreshSettings() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/settings/departments");
}

function departmentError(error, fallback) {
  if (error?.code === "P2002") return { error: "A department with this name already exists." };
  if (error?.code === "P2025") return { error: "That department or user no longer exists." };
  if (error?.code === "P2003") return { error: "The department is in use or is no longer available." };

  recordServerError("/dashboard/settings/departments", fallback);
  return { error: fallback };
}

export async function createDepartment(_state, formData) {
  await requireUser();
  const data = parseName(formData);
  if (!data) return { error: "Enter a department name with up to 80 characters." };

  try {
    await prisma.department.create({ data });
  } catch (error) {
    return departmentError(error, "Unable to create the department.");
  }
  refreshSettings();
  return { success: "Department created." };
}

export async function renameDepartment(id, _state, formData) {
  await requireUser();
  const data = parseName(formData);
  if (!data) return { error: "Enter a department name with up to 80 characters." };

  try {
    await prisma.department.update({ where: { id }, data });
  } catch (error) {
    return departmentError(error, "Unable to update the department.");
  }
  refreshSettings();
  return { success: "Department updated." };
}

export async function deleteDepartment(id) {
  await requireUser();

  try {
    await prisma.department.delete({ where: { id } });
  } catch (error) {
    if (error?.code === "P2003") {
      return { error: "Move or unassign the department’s users before deleting it." };
    }
    return departmentError(error, "Unable to delete the department.");
  }
  refreshSettings();
  return { success: "Department deleted." };
}
