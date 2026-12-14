import { prisma } from "@/lib/prisma";

export async function readBackupData() {
  const [departments, users, dailyHours, reports, recipients, customRecipients] = await prisma.$transaction([
    prisma.department.findMany({ select: { id: true, name: true, nameKey: true } }),
    prisma.user.findMany({ select: { id: true, name: true, title: true, username: true,
      email: true, role: true, status: true, departmentId: true } }),
    prisma.technicianDailyHours.findMany({ select: { technicianId: true, date: true, hoursProduced: true,
      hoursWorked: true, emergencyHours: true, warrantyHours: true, overtimeHours: true,
      workStatus: true, notes: true, savedAt: true, savedByName: true, wasUpdated: true } }),
    prisma.scheduledReport.findMany({ select: { id: true, name: true, subject: true, schedules: true,
      days: true, reportingTime: true, timezone: true } }),
    prisma.scheduledReportRecipient.findMany({ select: { reportId: true, userId: true } }),
    prisma.scheduledReportCustomRecipient.findMany({ select: { reportId: true, email: true, name: true } }),
  ], { isolationLevel: "RepeatableRead" });

  return JSON.parse(JSON.stringify({ departments, users, dailyHours, reports, recipients, customRecipients }));
}
