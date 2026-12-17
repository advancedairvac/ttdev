import { getAuthenticatedUser } from "@/lib/auth";
import { hourRows } from "@/lib/hours/totals";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";

const fields = {
  workStatus: true,
  notes: true,
  savedAt: true,
  savedByName: true,
  wasUpdated: true,
  ...Object.fromEntries(hourRows.map(([key]) => [key, true])),
};

export async function GET() {
  if (!(await getAuthenticatedUser())) return Response.json({ error: "Sign in to view technician hours." }, { status: 401 });
  try {
    const rows = await prisma.technicianDailyHours.findMany({
      where: { technician: { role: { in: ["TECHNICIAN", "ADMIN"] }, status: "ACTIVE", OR: [{ role: "TECHNICIAN" }, { departmentId: { not: null } }] } },
      orderBy: [{ date: "asc" }, { technicianId: "asc" }],
      select: { technicianId: true, date: true, technician: { select: { departmentId: true } }, ...fields },
    });
    const entries = rows.map(({ date, technician, ...row }) => ({
      ...row,
      departmentId: technician.departmentId,
      date: date.toISOString().slice(0, 10),
      ...Object.fromEntries(hourRows.map(([key]) => [key, row[key] === null ? null : Number(row[key])])),
    }));
    return Response.json({ entries }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    recordServerError("/api/dashboard/hours-dataset", "All technician hours could not be loaded");
    return Response.json({ error: "Unable to load technician hours." }, { status: 500 });
  }
}
