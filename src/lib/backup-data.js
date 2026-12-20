import { prisma } from "@/lib/prisma";

export async function readBackupData() {
  const departments = await prisma.department.findMany({ select: { id: true, name: true, nameKey: true } });
  const dailyHours = await prisma.technicianDailyHours.findMany({ select: { technicianId: true, date: true, hoursProduced: true,
      hoursWorked: true, emergencyHours: true, warrantyHours: true, overtimeHours: true,
      workStatus: true, notes: true, savedAt: true, savedByName: true, wasUpdated: true } });
  const reports = await prisma.scheduledReport.findMany({ select: { id: true, name: true, subject: true, schedules: true,
      days: true, reportingTime: true, timezone: true } });
  const recipients = await prisma.scheduledReportRecipient.findMany({ select: { reportId: true, userId: true } });
  const customRecipients = await prisma.scheduledReportCustomRecipient.findMany({ select: { reportId: true, email: true, name: true } });

  const users = await prisma.user.findMany({ select: { id: true } });
  return JSON.parse(JSON.stringify({ departments, users, dailyHours, reports, recipients, customRecipients }));
}
