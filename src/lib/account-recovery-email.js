import { randomBytes } from "node:crypto";

import { accountRecoveryUrl, hashToken } from "@/lib/account-recovery";
import { prisma } from "@/lib/prisma";

const cooldown = 5 * 60_000;

export async function sendAccountRecovery(user, kind, { includeUsername = false } = {}) {
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  const key = process.env.RESEND_API_KEY;
  if (!from || !key) throw new Error("Recovery email is not configured.");

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const now = new Date();
  const isCredentials = kind === "credentials";
  const isPassword = kind === "password";
  const body = isCredentials
    ? `Your current username is ${user.username || "not set"}. Open this link to review or change your username and password. The link expires in one hour.\n\n${accountRecoveryUrl(token, "/reset-password")}\n\nIf you did not request this, you can ignore this email.`
    : isPassword
      ? `Reset your Tech Tracker password using this link. It expires in one hour.\n\n${accountRecoveryUrl(token, "/reset-password")}\n\nIf you did not request this, you can ignore this email.`
      : `You can sign in to Tech Tracker using ${user.username ? `the username ${user.username} or ` : ""}your registered email address, ${user.email}.`;

  const reserved = await prisma.$executeRaw`
    INSERT INTO "AccountRecoveryRequest" ("userId", "kind", "tokenHash", "email", "sessionVersion", "requestedAt", "expiresAt")
    SELECT "id", ${kind}, ${tokenHash}, "email", "sessionVersion", ${now}, ${new Date(+now + 3_600_000)}
    FROM "User"
    WHERE "id" = ${user.id} AND "email" = ${user.email} AND "sessionVersion" = ${user.sessionVersion}
      AND "role" IN ('ADMIN', 'DEVELOPER') AND "status" = 'ACTIVE' AND "passwordHash" IS NOT NULL
    FOR UPDATE
    ON CONFLICT ("userId", "kind") DO UPDATE
    SET "tokenHash" = EXCLUDED."tokenHash", "email" = EXCLUDED."email",
        "sessionVersion" = EXCLUDED."sessionVersion", "requestedAt" = EXCLUDED."requestedAt", "expiresAt" = EXCLUDED."expiresAt"
    WHERE "AccountRecoveryRequest"."requestedAt" <= ${new Date(+now - cooldown)}
  `;
  if (!reserved) return false;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: from.includes("<") ? from : `Tech Tracker <${from}>`, to: [user.email], subject: isCredentials ? "Reset your Tech Tracker username and password" : isPassword ? "Reset your Tech Tracker password" : "Your Tech Tracker username", text: body }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) {
    await prisma.$executeRaw`DELETE FROM "AccountRecoveryRequest" WHERE "tokenHash" = ${tokenHash}`;
    throw new Error(`Recovery email rejected (${response.status}).`);
  }
  return true;
}
