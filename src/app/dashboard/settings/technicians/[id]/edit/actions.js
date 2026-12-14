"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { sendAccountRecovery } from "@/lib/account-recovery-email";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";
import { readTechnicianFields } from "@/lib/technician-fields";

const listPath = "/dashboard/settings/technicians";
const roles = ["TECHNICIAN", "ADMIN"];
const statuses = ["ACTIVE", "TERMINATED", "LEAVE"];

export async function updateTechnician(id, _previousState, formData) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  const { values, errors } = readTechnicianFields(formData);
  values.departmentId = String(formData.get("departmentId") ?? "unassigned");
  const selectedRole = formData.get("role");
  const selectedStatus = formData.get("status") || null;

  if (selectedRole !== null && !roles.includes(selectedRole)) errors.role = "Choose a valid role.";
  if (selectedStatus !== null && !statuses.includes(selectedStatus)) errors.status = "Choose a valid account status.";
  if (user.role !== "ADMIN" && (selectedRole !== null || selectedStatus !== null)) {
    return { values, error: "Only an administrator can change role or account status." };
  }
  if (roles.includes(selectedRole)) values.role = selectedRole;
  if (statuses.includes(selectedStatus)) values.status = selectedStatus;
  if (Object.keys(errors).length) return { values, errors };

  const duplicateEmail = "That email is already in use.";
  const allowedRoles = user.role === "ADMIN" ? roles : ["TECHNICIAN"];
  let revokeSessions;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const account = await tx.user.findUnique({
        where: { id, role: { in: allowedRoles } },
        select: { role: true, status: true, email: true },
      });
      if (!account) return { error: "This account is no longer available." };

      if (values.email !== account.email) {
        const identifier = { equals: values.email, mode: "insensitive" };
        const existing = await tx.user.findFirst({
          where: { id: { not: id }, OR: [{ email: identifier }, { username: identifier }] },
          select: { id: true },
        });
        if (existing) return { error: duplicateEmail };
      }

      const nextRole = values.role ?? account.role;
      const nextStatus = values.status ?? account.status;
      if (account.role === "ADMIN" && account.status === "ACTIVE" &&
          (nextRole !== "ADMIN" || nextStatus !== "ACTIVE")) {
        const otherAdmins = await tx.user.count({ where: { id: { not: id }, role: "ADMIN", status: "ACTIVE" } });
        if (otherAdmins === 0) return { error: "At least one active Admin must remain." };
      }

      const sessionsChanged = nextRole !== account.role || nextStatus !== account.status;
      await tx.user.update({
        where: { id, role: account.role, status: account.status },
        data: {
          ...values,
          title: values.title || null,
          departmentId: values.departmentId === "unassigned" ? null : values.departmentId,
          ...(sessionsChanged ? { sessionVersion: { increment: 1 } } : {}),
        },
        select: { id: true },
      });
      return { sessionsChanged };
    }, { isolationLevel: "Serializable" });
    if (result.error) return { values, error: result.error };
    revokeSessions = result.sessionsChanged;
  } catch (error) {
    if (error?.code === "P2002") return { values, error: duplicateEmail };
    if (error?.code === "P2025" || error?.code === "P2034") return { values, error: "This account changed. Reload the page and try again." };
    if (error?.code === "P2003") return { values, errors: { departmentId: "Choose an available department." } };

    recordServerError(listPath, "Technician details could not be updated");
    return { values, error: "Unable to update this technician. Please try again." };
  }

  revalidatePath("/dashboard", id === user.id ? "layout" : "page");
  revalidatePath("/dashboard/settings");
  revalidatePath(listPath);
  if (id === user.id && revokeSessions) redirect("/login");
  if (revokeSessions) redirect(listPath);
  return { values, success: "Account updated." };
}

export async function sendTechnicianRecovery(id) {
  const admin = await getAuthenticatedUser();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN") return { error: "Only an administrator can send account recovery emails." };

  try {
    const account = await prisma.user.findUnique({
      where: { id, role: { in: roles }, status: "ACTIVE", passwordHash: { not: null } },
      select: { id: true, email: true, username: true, sessionVersion: true },
    });
    if (!account) return { error: "Recovery is available for active accounts with a password." };
    const sent = await sendAccountRecovery(account, "password", { includeUsername: true });
    return sent ? { success: "Sign-in details and a password reset link were sent to this account’s email." }
      : { error: "A link was recently requested. Wait five minutes before sending another." };
  } catch {
    recordServerError(listPath, "Account recovery email could not be sent");
    return { error: "Unable to confirm the recovery email. Try again shortly." };
  }
}
