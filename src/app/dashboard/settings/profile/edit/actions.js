"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";
import { readTechnicianFields } from "@/lib/technician-fields";
import { sendAccountRecovery } from "@/lib/account-recovery-email";

export async function updateProfile(_state, formData) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");

  const { values, errors } = readTechnicianFields(formData);
  if (Object.keys(errors).length) return { values, errors };

  try {
    const result = await prisma.$transaction(async (tx) => {
      if (values.email !== user.email) {
        const identifier = { equals: values.email, mode: "insensitive" };
        const taken = await tx.user.findFirst({
          where: { id: { not: user.id }, OR: [{ email: identifier }, { username: identifier }] },
          select: { id: true },
        });
        if (taken) return { values, errors: { email: "This sign-in identifier is already in use." } };
      }

      const updated = await tx.user.updateMany({
        where: { id: user.id, status: "ACTIVE", sessionVersion: user.sessionVersion },
        data: { ...values, title: values.title || null },
      });
      return updated.count ? null : { values, error: "Your session changed. Sign in again to update your profile." };
    }, { isolationLevel: "Serializable" });
    if (result) return result;
  } catch (error) {
    if (error.code === "P2002" || error.code === "P2034") {
      return { values, error: "The account details changed or are already in use. Check your entries and try again." };
    }
    recordServerError("/dashboard/settings/profile/edit", "Profile update failed");
    return { values, error: "Unable to update your profile. Try again." };
  }

  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/settings");
}

export async function sendProfileResetLink() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { id: true, email: true, username: true, sessionVersion: true, passwordHash: true, role: true, status: true } });
  if (!account?.email || !account.passwordHash || account.status !== "ACTIVE" || !["ADMIN", "DEVELOPER"].includes(account.role)) {
    return { error: "Account recovery is not available for this account." };
  }
  try {
    const usernameSent = await sendAccountRecovery(account, "username");
    const passwordSent = await sendAccountRecovery(account, "password");
    if (!usernameSent || !passwordSent) return { error: "Please wait a few minutes before requesting another reset email." };
  } catch {
    recordServerError("/dashboard/settings/profile/edit", "Profile recovery email could not be sent");
    return { error: "Unable to send the reset email. Check email configuration and try again." };
  }
  return { success: "Reset instructions were sent to your registered email address." };
}
