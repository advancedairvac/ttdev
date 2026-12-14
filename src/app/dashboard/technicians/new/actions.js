"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";

import { accountRecoveryUrl, hashToken } from "@/lib/account-recovery";
import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";
import { readTechnicianFields } from "@/lib/technician-fields";

const selection = { id: true, email: true, role: true, status: true, passwordHash: true, sessionVersion: true };

export async function prepareTechnicianInvite(_previousState, formData) {
  if (!(await getAuthenticatedUser())) redirect("/login");

  const { values, errors } = readTechnicianFields(formData);
  if (Object.keys(errors).length) return { values, errors };

  try {
    const from = process.env.RESEND_FROM_EMAIL?.trim();
    const apiKey = process.env.RESEND_API_KEY;
    if (!from || !apiKey) return { values, error: "Invite email is unavailable. Configure the Resend sender and API key." };

    const token = randomBytes(32).toString("hex");
    const url = accountRecoveryUrl(token, "/accept-invite");
    const matches = await prisma.user.findMany({
      where: { email: { equals: values.email, mode: "insensitive" } },
      select: selection,
      take: 2,
    });
    let [user] = matches;
    if (matches.length > 1 || (user && (user.role !== "TECHNICIAN" || user.status !== "INVITED" || user.passwordHash))) {
      return { values, error: "That email is already in use." };
    }
    user ??= await prisma.user.create({
      data: { ...values, title: values.title || null, role: "TECHNICIAN", status: "INVITED" },
      select: selection,
    });

    const tokenHash = hashToken(token);
    const now = new Date();
    const reserved = await prisma.$executeRaw`
      INSERT INTO "AccountRecoveryRequest" ("userId", "kind", "tokenHash", "email", "sessionVersion", "requestedAt", "expiresAt")
      VALUES (${user.id}, 'invite', ${tokenHash}, ${user.email}, ${user.sessionVersion}, ${now}, ${new Date(+now + 86_400_000)})
      ON CONFLICT ("userId", "kind") DO UPDATE
      SET "tokenHash" = EXCLUDED."tokenHash", "email" = EXCLUDED."email",
          "sessionVersion" = EXCLUDED."sessionVersion", "requestedAt" = EXCLUDED."requestedAt", "expiresAt" = EXCLUDED."expiresAt"
      WHERE "AccountRecoveryRequest"."requestedAt" <= ${new Date(+now - 60_000)}
    `;
    if (!reserved) return { values, error: "An invitation was recently requested. Wait one minute before resending." };

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from, to: [user.email], subject: "Your Tech Tracker invitation",
        text: `You've been invited to Tech Tracker. Set your password using this link within 24 hours:\n\n${url}\n\nThen sign in with your email address and password.`,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      await prisma.$executeRaw`DELETE FROM "AccountRecoveryRequest" WHERE "tokenHash" = ${tokenHash}`;
      throw new Error("Resend rejected the invitation.");
    }

    return { success: "Invitation sent. The technician can set a password using the email link." };
  } catch (error) {
    if (error?.code === "P2002") return { values, error: "An invitation may already be in progress. Try again shortly." };

    recordServerError("/dashboard/technicians/new", "Technician invitation could not be sent.");
    return { values, error: "Unable to confirm the invitation email. You can retry with the same email address." };
  }
}
