import bcrypt from "bcryptjs";

import { prisma, refreshDatabaseCacheOnLogin } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { recordServerError } from "@/lib/server-diagnostics";

export async function POST(request) {
  try {
    const formData = await request.formData();

    const identifier = String(formData.get("username") ?? "").trim();

    const password = String(formData.get("password") ?? "");

    if (!identifier || !password) {
      return new Response(null, { status: 303, headers: { Location: "/login?error=invalid" } });
    }

    const user = await prisma.user.findFirst({
      select: { id: true, role: true, status: true, passwordHash: true, sessionVersion: true },
      where: {
        role: { in: ["ADMIN", "DEVELOPER"] },
        OR: [
          {
            username: {
              equals: identifier,
              mode: "insensitive",
            },
          },
          {
            email: {
              equals: identifier,
              mode: "insensitive",
            },
          },
        ],
      },
    });

    if (!user || user.status !== "ACTIVE" || !user.passwordHash) {
      console.warn("[login] Rejected account", { found: Boolean(user), status: user?.status ?? null, hasPasswordHash: Boolean(user?.passwordHash) });
      return new Response(null, { status: 303, headers: { Location: "/login?error=invalid" } });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      console.warn("[login] Password comparison failed for an active account");
      return new Response(null, { status: 303, headers: { Location: "/login?error=invalid" } });
    }

    await createSession(user);
    refreshDatabaseCacheOnLogin();

    return new Response(null, { status: 303, headers: { Location: "/dashboard" } });
  } catch (error) {
    console.error("Login failed:", error);
    recordServerError("/api/auth/login", "Login failed");

    return new Response(null, { status: 303, headers: { Location: "/login?error=server" } });
  }
}
