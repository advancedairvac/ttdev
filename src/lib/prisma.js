import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  const url = connectionString ? new URL(connectionString) : null;
  const sslMode = url?.searchParams.get("sslmode")?.toLowerCase();

  if (["prefer", "require", "verify-ca"].includes(sslMode)) {
    url.searchParams.set("sslmode", "verify-full");
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: url?.toString() }, { schema: url?.searchParams.get("schema") ?? undefined }),
  });
}

export const prisma = globalThis.techTrackerPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.techTrackerPrisma = prisma;
}
