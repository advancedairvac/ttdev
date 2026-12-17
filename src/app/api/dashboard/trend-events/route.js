import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";

const hourFields = new Map([
  ["emergency", "emergencyHours"],
  ["warranty", "warrantyHours"],
  ["overtime", "overtimeHours"],
]);

function parseDate(key) {
  if (!key || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const date = new Date(key + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === key ? date : null;
}

export async function GET(request) {
  if (!(await getAuthenticatedUser())) {
    return Response.json({ error: "Sign in to view trend data." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const report = params.get("report");
  const field = hourFields.get(report);
  const start = parseDate(params.get("start"));
  const end = parseDate(params.get("end"));
  if ((!field && report !== "callouts") || !start || !end || start > end) {
    return Response.json({ error: "Choose a valid report and date range." }, { status: 400 });
  }

  const departmentId = params.get("department");
  const technicianId = params.get("technician");
  try {
    const rows = await prisma.technicianDailyHours.findMany({
      where: {
        date: { gte: start, lte: end },
        ...(field ? { [field]: { gt: 0 } } : { workStatus: "CALLED_OUT" }),
        ...(technicianId ? { technicianId } : {}),
        technician: { role: { in: ["TECHNICIAN", "ADMIN"] }, status: "ACTIVE", OR: [{ role: "TECHNICIAN" }, { departmentId: { not: null } }], ...(departmentId ? { departmentId } : {}) },
      },
      orderBy: { date: "asc" },
      select: { technicianId: true, date: true, ...(field ? { [field]: true } : {}) },
    });
    const entries = rows.map((row) => ({
      technicianId: row.technicianId,
      date: row.date.toISOString().slice(0, 10),
      amount: field ? Number(row[field]) : 1,
    }));
    return Response.json({ entries }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    recordServerError("/api/dashboard/trend-events", "Trend report could not be loaded");
    return Response.json({ error: "Unable to load trend results." }, { status: 500 });
  }
}
