import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";

export async function GET(request) {
  if (!(await getAuthenticatedUser())) {
    return Response.json({ error: "Sign in to view monthly hours." }, { status: 401 });
  }

  const key = new URL(request.url).searchParams.get("start");
  if (!key || !/^(?!0000)\d{4}-(0[1-9]|1[0-2])-01$/.test(key)) {
    return Response.json({ error: "Choose a valid month." }, { status: 400 });
  }

  const start = new Date(`${key}T00:00:00Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);

  try {
    const totals = await prisma.technicianDailyHours.groupBy({
      by: ["technicianId"],
      where: {
        date: { gte: start, lt: end },
        technician: { role: { in: ["TECHNICIAN", "ADMIN"] }, status: "ACTIVE", OR: [{ role: "TECHNICIAN" }, { departmentId: { not: null } }] },
      },
      _sum: { hoursProduced: true, hoursWorked: true },
      _avg: { hoursProduced: true, hoursWorked: true },
    });
    const entries = Object.fromEntries(totals.map(({ technicianId, _sum, _avg }) => [
      technicianId,
      [_sum.hoursProduced, _avg.hoursProduced, _sum.hoursWorked, _avg.hoursWorked]
        .map((value) => value === null ? null : Number(value)),
    ]));
    return Response.json({ entries }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    recordServerError("/api/dashboard/monthly-hours", "Monthly technician hours could not be loaded");
    return Response.json({ error: "Unable to load monthly hours." }, { status: 500 });
  }
}
