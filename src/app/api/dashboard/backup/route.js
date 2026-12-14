import { getAuthenticatedUser } from "@/lib/auth";
import { readBackupData } from "@/lib/backup-data";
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
  if ((await getAuthenticatedUser())?.role !== "ADMIN") return json({ error: "Admin access required." }, 403);
  try {
    const data = await readBackupData();
    const exportedAt = new Date().toISOString();
    return Response.json({ format: backupFormat, version: backupVersion, exportedAt, data }, {
      headers: { ...headers, "Content-Disposition": `attachment; filename="tech-tracker-backup-${exportedAt.slice(0, 10)}.json"` },
    });
  } catch {
    recordServerError("/api/dashboard/backup", "Backup export failed");
    return json({ error: "Unable to create a backup." }, 500);
  }
}

export async function POST(request) {
  if ((await getAuthenticatedUser())?.role !== "ADMIN") return json({ error: "Admin access required." }, 403);
  try {
    const backup = await readFile(request);
    if (backup instanceof Response) return backup;
    const error = validateBackup(backup);
    if (error) return json({ error }, 400);
    return json({ exportedAt: backup.exportedAt, sections: previewBackup(backup.data, await readBackupData()) });
  } catch {
    recordServerError("/api/dashboard/backup", "Backup preview failed");
    return json({ error: "Unable to preview the backup." }, 500);
  }
}
