import { createHash } from "node:crypto";

import { prisma } from "@/lib/prisma";

export const hashToken = (token) => createHash("sha256").update(token).digest("hex");
export const isRecoveryToken = (token) => typeof token === "string" && /^[a-f0-9]{64}$/.test(token);

export function accountRecoveryUrl(token, path) {
  const origin = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");
  const url = new URL(path, origin);
  if (url.protocol !== "https:" && !(url.protocol === "http:" &&
      process.env.NODE_ENV === "development" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
    throw new Error("Configure a trusted HTTPS APP_URL for account recovery.");
  }
  url.searchParams.set("token", token);
  return url.toString();
}

export async function isValidAccountLink(token, kind) {
  if (!isRecoveryToken(token)) return false;

  const [request] = await prisma.$queryRaw`
    SELECT 1 FROM "AccountRecoveryRequest" r JOIN "User" u ON u."id" = r."userId"
    WHERE r."tokenHash" = ${hashToken(token)} AND r."kind" = ${kind}
      AND r."expiresAt" > ${new Date()} AND u."email" = r."email"
      AND u."sessionVersion" = r."sessionVersion"
      AND ((r."kind" = 'password' AND u."status" = 'ACTIVE' AND u."role" IN ('ADMIN', 'DEVELOPER') AND u."passwordHash" IS NOT NULL)
        OR (r."kind" = 'invite' AND u."status" = 'INVITED' AND u."role" = 'ADMIN' AND u."passwordHash" IS NULL))
  `;
  return Boolean(request);
}
