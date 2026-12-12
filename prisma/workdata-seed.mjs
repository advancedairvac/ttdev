import "dotenv/config";
import { readFile } from "node:fs/promises";

import { technicianDepartments } from "../src/config/technician-departments.mjs";

const defaultFile = new URL("../V2 data Daily Hours/v1-daily-hours-review.json", import.meta.url);
const statuses = new Map([
  ["worked", "WORKED"],
  ["calledOut", "CALLED_OUT"],
  ["unreported", "NO_DATA_RECEIVED"],
]);
const roster = new Map(technicianDepartments.flatMap(({ technicians }) =>
  technicians.map(({ name, username }) => [normalize(name), username]),
));

function normalize(name) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

function readHours(value, location) {
  if (value == null) return null;
  if (!Number.isFinite(value) || value < 0 || value > 9999.99 || Number(value.toFixed(2)) !== value) {
    throw new Error(`Invalid hours for ${location}.`);
  }
  return value.toFixed(2);
}

function parseRows(source) {
  const keys = new Set();
  return source.dailyHours.flatMap(({ date, entries }) => {
    const day = new Date(`${date}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000") ||
        !Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date) {
      throw new Error(`Invalid work date: ${date}.`);
    }
    return entries.map((row) => {
      const location = `${date} / ${row.technicianId}`;
      if (!/^TECH-\d+$/.test(row.technicianId) || typeof row.technician !== "string" ||
          !row.technician.trim() || !statuses.has(row.attendance) ||
          !["active", "archived"].includes(row.technicianStatusAtExport) || keys.has(location)) {
        throw new Error(`Invalid or duplicate review row: ${location}.`);
      }
      keys.add(location);
      const savedAt = row.savedAt == null ? null : new Date(row.savedAt);
      if ((savedAt && (!Number.isFinite(savedAt.getTime()) || typeof row.savedBy !== "string" || !row.savedBy.trim())) ||
          (!savedAt && row.savedBy != null)) {
        throw new Error(`Invalid save attribution for ${location}.`);
      }
      return {
        legacyId: row.technicianId,
        name: row.technician,
        archived: row.technicianStatusAtExport === "archived",
        departmentId: row.departmentId === "hvac" ? "hvac-r" : row.departmentId,
        data: {
          date: day,
          workStatus: statuses.get(row.attendance),
          hoursProduced: readHours(row.hoursProduced, location),
          hoursWorked: readHours(row.hoursWorked, location),
          emergencyHours: readHours(row.emergencyHours, location),
          warrantyHours: readHours(row.warrantyHours, location),
          overtimeHours: readHours(row.overtimeHours, location),
          notes: row.notes || null,
          savedAt,
          savedByName: row.savedBy ?? null,
          wasUpdated: row.recordedSaveCount > 1,
        },
      };
    });
  });
}

function rowKey({ technicianId, date }) {
  return `${technicianId}:${date.toISOString().slice(0, 10)}`;
}

async function importHours(db, rows, apply) {
  const users = await db.user.findMany({
    where: { role: "TECHNICIAN" },
    select: { id: true, name: true, email: true, username: true, status: true, departmentId: true },
  });
  const departments = new Set((await db.department.findMany({ select: { id: true } })).map(({ id }) => id));
  const identities = new Map();
  const archives = [];
  const issues = [];

  for (const row of rows) {
    if (identities.has(row.legacyId)) continue;
    const name = row.legacyId === "TECH-022" ? "Jack Vanderbilt" : row.name;
    const username = roster.get(normalize(name));
    const email = `archive-${row.legacyId.toLowerCase()}@example.invalid`;
    const matches = users.filter((user) =>
      (username && user.username === username) || normalize(user.name) === normalize(name) ||
      (row.archived && user.email === email),
    );
    if (matches.length === 1 && matches[0].departmentId === row.departmentId &&
        (!row.archived || matches[0].status === "TERMINATED")) {
      identities.set(row.legacyId, matches[0].id);
    } else if (matches.length === 0 && row.archived && departments.has(row.departmentId)) {
      const archive = { id: `v1-archive-${row.legacyId.toLowerCase()}`, name, email,
        role: "TECHNICIAN", status: "TERMINATED", departmentId: row.departmentId };
      archives.push(archive);
      identities.set(row.legacyId, archive.id);
    } else {
      issues.push(`${row.legacyId} ${name} (${row.departmentId}): ${matches.length} candidate(s), expected one matching technician and department.`);
      identities.set(row.legacyId, null);
    }
  }
  if (issues.length) throw new Error(issues.join("\n"));
  if (new Set(identities.values()).size !== identities.size) {
    throw new Error("Multiple V1 technicians map to the same V2 account.");
  }

  const data = rows.map(({ legacyId, data: fields }) => ({ ...fields, technicianId: identities.get(legacyId) }));
  const dates = [...new Map(data.map(({ date }) => [date.toISOString(), date])).values()];
  const existing = await db.technicianDailyHours.findMany({
    where: { technicianId: { in: [...identities.values()] }, date: { in: dates } },
    select: { technicianId: true, date: true },
  });
  const occupied = new Set(existing.map(rowKey));
  const incoming = new Set(data.map(rowKey));
  const updates = data.filter((row) => occupied.has(rowKey(row)));
  const inserts = data.filter((row) => !occupied.has(rowKey(row)));
  const summary = {
    rows: data.length,
    inserts: inserts.length,
    overwrites: updates.length,
    otherExistingRowsForMappedTechniciansOnSourceDates: existing.filter((row) => !incoming.has(rowKey(row))).length,
    archivedAccountsToCreate: archives.map(({ name }) => name),
  };

  if (apply) {
    if (archives.length) await db.user.createMany({ data: archives });
    if (inserts.length) await db.technicianDailyHours.createMany({ data: inserts });
    for (const { technicianId, date, ...fields } of updates) {
      await db.technicianDailyHours.update({
        where: { technicianId_date: { technicianId, date } },
        data: fields,
      });
    }
  }
  return summary;
}

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith("--")) ?? defaultFile;
const apply = args.includes("--apply");
let prisma;

try {
  if (args.some((arg) => arg.startsWith("--") && arg !== "--apply") ||
      args.filter((arg) => !arg.startsWith("--")).length > 1) {
    throw new Error("Usage: node prisma/workdata-seed.mjs [review-json-path] [--apply]");
  }
  const source = JSON.parse((await readFile(file, "utf8")).replace(/^\uFEFF/, ""));
  const rows = parseRows(source);
  if (!rows.length || (source.summary?.rows != null && source.summary.rows !== rows.length)) {
    throw new Error("The review file has no rows or its row count is inconsistent.");
  }
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing.");
  ({ prisma } = await import("../src/lib/prisma.js"));
  const report = apply
    ? await prisma.$transaction((tx) => importHours(tx, rows, true), {
      isolationLevel: "Serializable", maxWait: 15_000, timeout: 180_000,
    })
    : await importHours(prisma, rows, false);
  console.log(apply ? "Import committed." : "Preview complete. No changes written.");
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma?.$disconnect();
}
