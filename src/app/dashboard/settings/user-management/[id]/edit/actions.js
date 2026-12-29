"use server";

import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { accountRecoveryUrl, hashToken } from "@/lib/account-recovery";
import { sendAccountRecovery } from "@/lib/account-recovery-email";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";
import { readTechnicianFields } from "@/lib/technician-fields";

const listPath = "/dashboard/settings/user-management";
const roles = ["TECHNICIAN", "ADMIN"];
const statuses = ["ACTIVE", "TERMINATED", "LEAVE"];

export async function updateTechnician(id, _previousState, formData) {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login");
  if (!canManageWorkspace(user)) return { error: "Only an Admin or Developer can update this account." };

  const role = formData.get("role");
  const status = formData.get("status") || null;
  const { values, errors } = readTechnicianFields(formData, { requireEmail: role === "ADMIN" });
  const department = String(formData.get("departmentId") ?? "unassigned");
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  if (!roles.includes(role)) errors.role = "Choose a valid role.";
  if (status !== null && !statuses.includes(status)) errors.status = "Choose a valid status.";
  if (role === "ADMIN" && username && !/^[a-z0-9][a-z0-9._-]{0,99}$/.test(username)) {
    errors.username = "Use up to 100 letters, numbers, periods, underscores or hyphens.";
  }
  if (Object.keys(errors).length) return { errors };

  const email = role === "ADMIN" ? values.email : null;
  const nextUsername = role === "ADMIN" ? username || null : null;
  let result;
  try {
    result = await prisma.$transaction(async (tx) => {
      const account = await tx.user.findUnique({
        where: { id, role: { in: roles } },
        select: { role: true, status: true, email: true, username: true, passwordHash: true },
      });
      if (!account) return { error: "This account is no longer available." };

      if (email) {
        for (const [field, value] of [["email", email], ["username", nextUsername]]) {
          if (!value) continue;
          const identifier = { equals: value, mode: "insensitive" };
          const existing = await tx.user.findFirst({
            where: { id: { not: id }, OR: [{ email: identifier }, { username: identifier }] },
            select: { id: true },
          });
          if (existing) return { errors: { [field]: "This sign-in identifier is already in use." } };
        }
      }

      const promoted = account.role === "TECHNICIAN" && role === "ADMIN";
      const requestedStatus = status ?? (account.status === "INVITED" && role === "TECHNICIAN" ? "ACTIVE" : account.status);
      const nextStatus = promoted || (role === "ADMIN" && requestedStatus === "ACTIVE" && !account.passwordHash)
        ? "INVITED" : requestedStatus;
      if (account.role === "ADMIN" && account.status === "ACTIVE" &&
          (role !== "ADMIN" || nextStatus !== "ACTIVE")) {
        const otherAdmins = await tx.user.count({
          where: { id: { not: id }, role: "ADMIN", status: "ACTIVE", passwordHash: { not: null }, email: { not: null } },
        });
        if (!otherAdmins) return { error: "At least one active Admin with sign-in access must remain." };
      }

      const revoke = role !== account.role || nextStatus !== account.status ||
        email !== account.email || nextUsername !== account.username;
      await tx.user.update({
        where: { id },
        data: {
          name: values.name, title: values.title || null, role, status: nextStatus, email, username: nextUsername,
          departmentId: department === "unassigned" ? null : department,
          ...(role === "TECHNICIAN" || promoted ? { passwordHash: null } : {}),
          ...(revoke ? { sessionVersion: { increment: 1 } } : {}),
        },
      });
      if (revoke || role === "TECHNICIAN") {
        await tx.$executeRaw`DELETE FROM "AccountRecoveryRequest" WHERE "userId" = ${id}`;
      }
      if (role === "TECHNICIAN" || promoted) {
        await tx.scheduledReportRecipient.deleteMany({ where: { userId: id } });
      }
      return { revoke, invited: nextStatus === "INVITED" };
    }, { isolationLevel: "Serializable" });
    if (result.error || result.errors) return result;
  } catch (error) {
    if (error?.code === "P2002") return { error: "That sign-in identifier is already in use." };
    if (error?.code === "P2003") return { errors: { departmentId: "Choose an available department." } };
    if (error?.code === "P2034") return { error: "This account changed. Try again." };
    recordServerError(listPath, "Technician details could not be updated");
    return { error: "Unable to update this account. Try again." };
  }

  revalidatePath("/dashboard", id === user.id ? "layout" : "page");
  revalidatePath("/dashboard/settings");
  revalidatePath(listPath);
  revalidatePath(`${listPath}/${id}/edit`);
  if (id === user.id && result.revoke) redirect("/login");
  return { success: result.invited ? "Admin saved. Send the invite to enable sign-in." : "Account updated." };
}

export async function sendAdminInvite(id) {
  const admin = await getAuthenticatedUser();
  if (!admin) redirect("/login");
  if (!canManageWorkspace(admin)) return { error: "Only an Admin or Developer can send invites." };

  try {
    const from = process.env.RESEND_FROM_EMAIL?.trim();
    const apiKey = process.env.RESEND_API_KEY;
    if (!from || !apiKey) return { error: "Configure the Resend sender and API key." };
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, sessionVersion: true, role: true, status: true, passwordHash: true },
    });
    if (!user?.email) return { error: "This account has no email address. Save an email before sending an invite." };
    if (!canManageWorkspace(user)) return { error: "Invites can only be sent to Admin accounts." };
    if (user.status !== "INVITED" || user.passwordHash !== null) {
      await prisma.user.update({ where: { id }, data: { status: "INVITED", passwordHash: null, sessionVersion: { increment: 1 } } });
      user.sessionVersion += 1;
    }
    const token = randomBytes(32).toString("hex");
    const url = accountRecoveryUrl(token, "/accept-invite");
    const tokenHash = hashToken(token);
    const now = new Date();
    const reserved = await prisma.$executeRaw`
      INSERT INTO "AccountRecoveryRequest" ("userId", "kind", "tokenHash", "email", "sessionVersion", "requestedAt", "expiresAt")
      SELECT "id", 'invite', ${tokenHash}, "email", "sessionVersion", ${now}, ${new Date(+now + 86_400_000)}
      FROM "User"
      WHERE "id" = ${user.id} AND "email" = ${user.email} AND "sessionVersion" = ${user.sessionVersion}
        AND "role" = 'ADMIN'
      FOR UPDATE
      ON CONFLICT ("userId", "kind") DO UPDATE
      SET "tokenHash" = EXCLUDED."tokenHash", "email" = EXCLUDED."email",
          "sessionVersion" = EXCLUDED."sessionVersion", "requestedAt" = EXCLUDED."requestedAt", "expiresAt" = EXCLUDED."expiresAt"
      WHERE "AccountRecoveryRequest"."requestedAt" <= ${new Date(+now - 60_000)}
    `;
    if (!reserved) return { error: "An invitation was recently requested. Wait one minute before resending." };

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: from.includes("<") ? from : `Tech Tracker <${from}>`, to: [user.email], subject: "Your Tech Tracker admin invitation",
        text: `You've been invited to Tech Tracker as an admin. Set your password using this link within 24 hours:\n\n${url}\n\nThen sign in with your email address and password.`,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      await prisma.$executeRaw`DELETE FROM "AccountRecoveryRequest" WHERE "tokenHash" = ${tokenHash}`;
      throw new Error("Resend rejected the invitation.");
    }
    return { success: "Admin invitation sent." };
  } catch (error) {
    console.error("[account-invite] Send failed", error);
    recordServerError(listPath, "Admin invitation could not be sent");
    return { error: "Unable to confirm the invite email. Try again shortly." };
  }
}

export async function sendTechnicianRecovery(id) {
  const admin = await getAuthenticatedUser();
  if (!admin) redirect("/login");
  if (!canManageWorkspace(admin)) return { error: "Only an Admin or Developer can send account recovery emails." };

  try {
    const account = await prisma.user.findFirst({
      where: { id, role: "ADMIN", status: "ACTIVE", email: { not: null }, passwordHash: { not: null } },
      select: { id: true, email: true, username: true, sessionVersion: true },
    });
    if (!account) return { error: "Recovery is available for active accounts with a password." };
    const sent = await sendAccountRecovery(account, "credentials");
    return sent ? { success: "Sign-in details and a password reset link were sent to this account’s email." }
      : { error: "A link was recently requested. Wait five minutes before sending another." };
  } catch (error) {
    console.error("[account-recovery] Send failed", error);
    recordServerError(listPath, "Account recovery email could not be sent");
    return { error: "Unable to confirm the recovery email. Try again shortly." };
  }
}

