"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";

import { hashToken, isValidAccountLink } from "@/lib/account-recovery";
import { sendAccountRecovery } from "@/lib/account-recovery-email";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";
import { destroySession } from "@/lib/auth";

const route = "/forgot-password";

export async function requestAccountRecovery(kind, _state, formData) {
  const identifier = String(formData.get("identifier") ?? "").trim();
  const invalidInput = { error: kind === "username" ? "Check the email address and try again." : "Check the email address or username and try again.", identifier };
  if (!["username", "password"].includes(kind) || !identifier || identifier.length > 254) return invalidInput;

  try {
    const matches = await prisma.user.findMany({
      where: {
        status: "ACTIVE",
        role: { in: ["ADMIN", "DEVELOPER"] },
        email: { not: null },
        passwordHash: { not: null },
        OR: [
          { email: { equals: identifier, mode: "insensitive" } },
          ...(kind === "password" ? [{ username: { equals: identifier, mode: "insensitive" } }] : []),
        ],
      },
      select: { id: true, email: true, username: true, sessionVersion: true },
      take: 2,
    });
    if (matches.length !== 1) return invalidInput;
    const [user] = matches;

    const sent = await sendAccountRecovery(user, "credentials");
    if (!sent) return { error: "A reset email was recently requested. Wait five minutes and try again.", identifier };
    return { success: "Reset instructions were sent. Check your email inbox." };
  } catch {
    recordServerError(route, "Account recovery email could not be sent.");
    return { error: "Unable to send the reset email. Check your details and try again.", identifier };
  }
}

export async function resetPassword(_state, formData) {
  return setPassword(formData, formData.get("credentials") === "true" ? "credentials" : "password");
}

export async function acceptTechnicianInvite(_state, formData) {
  return setPassword(formData, "invite");
}

async function setPassword(formData, kind) {
  let diagnosticStage = "validate-link";
  const invite = kind === "invite";
  const token = formData.get("token");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirmPassword") ?? "");
  if (password.length < 4 || Buffer.byteLength(password, "utf8") > 72) {
    return { error: "Use at least 4 characters and no more than 72 UTF-8 bytes." };
  }
  const username = String(formData.get("username") ?? "").trim();
  if (kind === "credentials" && username.length > 100) return { error: "Username must be 100 characters or fewer." };
  if (password !== confirm) return { error: "The passwords do not match." };

  const invalid = { error: "This reset link is invalid, expired, or already used." };
  try {
    if (!(await isValidAccountLink(token, kind === "credentials" ? "credentials" : kind))) {
      return { ...invalid, debug: "recovery-token-validation-failed" };
    }
    const passwordHash = await bcrypt.hash(password, 12);
    diagnosticStage = "database-transaction";
    const changed = await prisma.$transaction(async (tx) => {
      const [candidate] = await tx.$queryRaw`
        SELECT "userId", "email" FROM "AccountRecoveryRequest"
        WHERE "tokenHash" = ${hashToken(token)} AND "kind" = ${kind} AND "expiresAt" > ${new Date()}
      `;
      if (!candidate) return "recovery-request-not-found-in-transaction";
      if (kind === "credentials" && username) {
        const taken = await tx.user.findFirst({ where: { id: { not: candidate.userId }, OR: [
          { username: { equals: username, mode: "insensitive" } }, { email: { equals: username, mode: "insensitive" } },
        ] }, select: { id: true } });
        if (taken) return "username-conflict";
      }
      const [request] = await tx.$queryRaw`
        DELETE FROM "AccountRecoveryRequest"
        WHERE "tokenHash" = ${hashToken(token)} AND "kind" = ${kind} AND "expiresAt" > ${new Date()}
        RETURNING "userId", "email"
      `;
      if (!request) return "recovery-request-consumed-before-update";
      const updated = await tx.user.updateMany({
        where: { id: request.userId },
        data: { passwordHash, ...(kind === "credentials" ? { username: String(formData.get("username") ?? "").trim() || null } : {}), sessionVersion: { increment: 1 }, ...(invite && { status: "ACTIVE" }) },
      });
      if (updated.count !== 1) {
        const failure = new Error("Recovery account update returned no rows.");
        failure.code = "ACCOUNT_UPDATE_ZERO_ROWS";
        throw failure;
      }
      return "updated";
    });
    if (changed !== "updated") {
      const message = changed === "username-conflict" ? "That username is already in use." : invalid.error;
      return { error: message, debug: changed };
    }
    if (!invite) await destroySession();
    redirect("/login?reset=success");
  } catch (error) {
    if (error?.digest?.startsWith("NEXT_REDIRECT")) throw error;
    console.error("[account-recovery] Reset submit failed", { stage: diagnosticStage, name: error?.name, code: error?.code });
    recordServerError("/reset-password", "Password reset could not be completed.");
    return { error: "Unable to reset your password right now. Try again.", debug: error?.code === "ACCOUNT_UPDATE_ZERO_ROWS" ? "account-update-count-zero-rolled-back" : `${diagnosticStage}-exception` };
  }
}
