import { createHash, timingSafeEqual } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

import { prisma } from "@/lib/prisma";
import { deliverReportEmail } from "@/lib/report-email";
import { dueReportRuns } from "@/lib/report-schedule";
import { loadScheduledReport } from "@/lib/scheduled-report-data";
import { recordServerError } from "@/lib/server-diagnostics";

export const runtime = "nodejs";

export async function POST(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "Cron secret is missing." }, { status: 503 });
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const now = new Date();
  const deadline = now.getTime() + 20_000;
  const result = { sent: 0, failed: 0, deferred: 0 };
  let nextSendAt = 0;

  try {
    const reports = await prisma.scheduledReport.findMany({
      orderBy: { id: "asc" },
      include: {
        recipients: {
          where: { user: { status: "ACTIVE", role: "ADMIN", email: { not: null } } },
          select: { user: { select: { email: true } } },
        },
        customRecipients: { select: { email: true } },
      },
    });

    const payloads = new Map();
    for (const report of reports) {
      for (const run of dueReportRuns(report, now)) {
        const emails = new Set([...report.recipients.map(({ user }) => user.email),
          ...report.customRecipients.map(({ email }) => email)].filter(Boolean).map((email) => email.trim().toLowerCase()));
        const runKey = `${report.id}/${run.frequency}/${run.date}`;
        const deliveries = await prisma.$queryRaw`
          SELECT "recipientKey" FROM "ScheduledReportDelivery" WHERE "runKey" = ${runKey}
        `;
        const delivered = new Set(deliveries.map(({ recipientKey }) => recipientKey));

        for (const email of emails) {
          if (!email) continue;
          const recipientKey = createHash("sha256").update(email).digest("hex");
          if (delivered.has(recipientKey)) continue;
          if (Date.now() >= deadline) {
            result.deferred++;
            continue;
          }

          const periodKey = `${run.frequency}/${run.date}`;
          if (!payloads.has(periodKey)) payloads.set(periodKey, await loadScheduledReport(run));
          await delay(Math.max(0, nextSendAt - Date.now()));
          nextSendAt = Date.now() + 550;
          const payload = { ...payloads.get(periodKey), email, subject: report.subject };
          const delivery = await deliverReportEmail(payload, `scheduled-report/${runKey}/${recipientKey}`);
          if (delivery.success) {
            await prisma.$executeRaw`
              INSERT INTO "ScheduledReportDelivery" ("reportId", "runKey", "recipientKey")
              VALUES (${report.id}, ${runKey}, ${recipientKey})
              ON CONFLICT ("runKey", "recipientKey") DO NOTHING
            `;
            result.sent++;
          } else {
            result.failed++;
          }
        }
      }
    }
    return Response.json(result, { status: result.failed ? 502 : 200 });
  } catch {
    recordServerError("/api/cron/scheduled-reports", "Scheduled report processing failed");
    return Response.json({ ...result, error: "Scheduled report processing failed." }, { status: 500 });
  }
}
