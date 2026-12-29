import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { getAuthenticatedUser } from "@/lib/auth";
import { readBackupData } from "@/lib/backup-data";
import { prisma } from "@/lib/prisma";
import { backupFormat, backupVersion, maxBackupBytes, previewBackup, validateBackup } from "@/lib/backup-format";
import { recordServerError } from "@/lib/server-diagnostics";

const headers = { "Cache-Control": "private, no-store" };
const json = (data, status = 200) => Response.json(data, { status, headers });

async function readFile(request) {
  const reader = request.body?.getReader();
  if (!reader) return json({ error: "Choose a backup file." }, 400);
  const chunks = [];
  let size = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBackupBytes) {
      await reader.cancel();
      return json({ error: "The backup must be 20 MB or smaller." }, 413);
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8").replace(/^\uFEFF/, ""));
  } catch {
    return json({ error: "The selected file is not valid JSON." }, 400);
  }
}

export async function GET() {
  if (!canManageWorkspace(await getAuthenticatedUser())) return json({ error: "Admin or Developer access required." }, 403);
  try {
    const { users: _users, ...data } = await readBackupData();
    const exportedAt = new Date().toISOString();
    return Response.json({ format: backupFormat, version: backupVersion, exportedAt, data }, {
      headers: { ...headers, "Content-Disposition": `attachment; filename="tech-tracker-backup-${exportedAt.slice(0, 10)}.json"` },
    });
  } catch (error) {
    console.error("[backup] Export failed", error);
    recordServerError("/api/dashboard/backup", "Backup export failed");
    return json({ error: "Unable to create a backup." }, 500);
  }
}

export async function POST(request) {
  if (!canManageWorkspace(await getAuthenticatedUser())) return json({ error: "Admin or Developer access required." }, 403);
  try {
    const backup = await readFile(request);
    if (backup instanceof Response) return backup;
    const error = validateBackup(backup);
    if (error) return json({ error }, 400);
    return json({ exportedAt: backup.exportedAt, sections: previewBackup(backup.data, await readBackupData()) });
  } catch (error) {
    console.error("[backup] Preview failed", error);
    recordServerError("/api/dashboard/backup", "Backup preview failed");
    return json({ error: "Unable to preview the backup." }, 500);
  }
}

export async function PUT(request) {
  if (!canManageWorkspace(await getAuthenticatedUser())) return json({ error: "Admin or Developer access required." }, 403);
  try {
    const { backup, mode } = await request.json();
    const error = validateBackup(backup);
    if (error) return json({ error }, 400);
    if (!["overwrite", "empty-only"].includes(mode)) return json({ error: "Choose a restore mode." }, 400);
    await prisma.$transaction(async (tx) => {
      if (mode === "overwrite") {
        await tx.scheduledReportRecipient.deleteMany();
        await tx.scheduledReportCustomRecipient.deleteMany();
        await tx.technicianDailyHours.deleteMany();
        await tx.scheduledReport.deleteMany();
        if (backup.data.departments.length) await tx.department.createMany({ data: backup.data.departments, skipDuplicates: true });
        for (const [key, model] of [["dailyHours", tx.technicianDailyHours], ["reports", tx.scheduledReport], ["recipients", tx.scheduledReportRecipient], ["customRecipients", tx.scheduledReportCustomRecipient]]) {
          if (backup.data[key].length) await model.createMany({ data: backup.data[key] });
        }
      } else {
        for (const [key, model] of [["departments", tx.department], ["dailyHours", tx.technicianDailyHours], ["reports", tx.scheduledReport], ["recipients", tx.scheduledReportRecipient], ["customRecipients", tx.scheduledReportCustomRecipient]]) {
          if (backup.data[key].length) await model.createMany({ data: backup.data[key], skipDuplicates: true });
        }
      }
    });
    return json({ restored: true, mode });
  } catch (error) {
    console.error("[backup] Restore failed", error);
    recordServerError("/api/dashboard/backup", "Backup restore failed");
    return json({ error: "Unable to restore the backup. No partial changes were committed." }, 500);
  }
}
