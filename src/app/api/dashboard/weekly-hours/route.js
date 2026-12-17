import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";

export async function GET(request) {
  if (!(await getAuthenticatedUser())) {
    return Response.json({ error: "Sign in to view weekly hours." }, { status: 401 });
  }

  const key = new URL(request.url).searchParams.get("start");
  const start = new Date(`${key}T00:00:00Z`);
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key) || key.startsWith("0000") ||
      start.getUTCDay() !== 1 || start.toISOString().slice(0, 10) !== key) {
    return Response.json({ error: "Choose a valid week." }, { status: 400 });
  }

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 4);

  try {
    const rows = await prisma.technicianDailyHours.findMany({
      where: {
        date: { gte: start, lte: end },
        technician: { role: { in: ["TECHNICIAN", "ADMIN"] }, status: "ACTIVE", OR: [{ role: "TECHNICIAN" }, { departmentId: { not: null } }] },
      },
      select: { technicianId: true, date: true, hoursProduced: true },
    });
    const entries = rows.map(({ technicianId, date, hoursProduced }) => ({
      technicianId,
      date: date.toISOString().slice(0, 10),
      hoursProduced: hoursProduced === null ? null : Number(hoursProduced),
    }));
    return Response.json({ entries }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    recordServerError("/api/dashboard/weekly-hours", "Weekly technician hours could not be loaded");
    return Response.json({ error: "Unable to load weekly hours." }, { status: 500 });
  }
}
