import { getAuthenticatedUser } from "@/lib/auth";
import { hourRows } from "@/lib/hours/totals";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/server-diagnostics";

const workStatuses = new Set(["NO_DATA_RECEIVED", "WORKED", "CALLED_OUT"]);
const entryFields = {
  workStatus: true,
  notes: true,
  savedAt: true,
  savedByName: true,
  wasUpdated: true,
  ...Object.fromEntries(hourRows.map(([key]) => [key, true])),
};

function parseDate(key) {
  if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key) || key.startsWith("0000")) return null;
  const date = new Date(key + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === key ? date : null;
}

function serializeEntry({ workStatus, notes, savedAt, savedByName, wasUpdated, ...hours }) {
  return {
    workStatus,
    notes,
    savedAt,
    savedByName,
    wasUpdated,
    ...Object.fromEntries(hourRows.map(([key]) => [key, hours[key] === null ? null : Number(hours[key])])),
  };
}

export async function GET(request) {
  if (!(await getAuthenticatedUser())) {
    return Response.json({ error: "Sign in to view technician hours." }, { status: 401 });
  }

  const date = parseDate(new URL(request.url).searchParams.get("date"));
  if (!date) {
    return Response.json({ error: "Choose a valid date." }, { status: 400 });
  }

  try {
    const rows = await prisma.technicianDailyHours.findMany({
      where: { date, technician: { role: { in: ["TECHNICIAN", "ADMIN"] }, status: "ACTIVE", OR: [{ role: "TECHNICIAN" }, { departmentId: { not: null } }] } },
      select: { technicianId: true, ...entryFields },
    });
    const entries = Object.fromEntries(rows.map(({ technicianId, ...entry }) => [
      technicianId, serializeEntry(entry),
    ]));
    return Response.json({ entries }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    recordServerError("/api/dashboard/technician-hours", "Technician hours could not be loaded");
    return Response.json({ error: "Unable to load technician hours." }, { status: 500 });
  }
}

export async function POST(request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return Response.json({ error: "Sign in to save technician hours." }, { status: 401 });
  }

  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return Response.json({ error: "Invalid hours submission." }, { status: 415 });
  }
  const submission = await request.json().catch(() => null);
  const { technicianId, date: dateKey, workStatus, notes } = submission ?? {};
  const date = parseDate(dateKey);
  if (!date || typeof technicianId !== "string" || !technicianId ||
      !workStatuses.has(workStatus) || typeof notes !== "string") {
    return Response.json({ error: "Check the date, technician and work status." }, { status: 400 });
  }

  const data = { workStatus, notes: notes.trim() ? notes : null };
  for (const [key, label] of hourRows) {
    const value = submission[key];
    if (value === "") {
      data[key] = null;
      continue;
    }
    const amount = typeof value === "string" && /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value)
      ? Number(value)
      : NaN;
    if (!Number.isFinite(amount) || amount < 0 || amount > 9999.99 || Number(amount.toFixed(2)) !== amount) {
      return Response.json({ error: `${label} must be between 0 and 9,999.99, with up to two decimal places.` }, { status: 400 });
    }
    data[key] = amount.toFixed(2);
  }

  try {
    const technician = await prisma.user.findUnique({
      where: { id: technicianId },
      select: { id: true, role: true, status: true, departmentId: true },
    });
    const canTrackHours = technician?.status === "ACTIVE" &&
      (technician.role === "TECHNICIAN" ||
        (technician.role === "ADMIN" && technician.departmentId !== null));
    if (!canTrackHours) {
      return Response.json({ error: "This technician is no longer active." }, { status: 404 });
    }

    data.savedAt = new Date();
    data.savedByName = user.name;
    const entry = await prisma.technicianDailyHours.upsert({
      where: { technicianId_date: { technicianId, date } },
      create: { technicianId, date, ...data },
      update: { ...data, wasUpdated: true },
      select: entryFields,
    });
    return Response.json({ entry: serializeEntry(entry) });
  } catch {
    recordServerError("/api/dashboard/technician-hours", "Technician hours could not be saved");
    return Response.json({ error: "Unable to save technician hours. Try again." }, { status: 500 });
  }
}
