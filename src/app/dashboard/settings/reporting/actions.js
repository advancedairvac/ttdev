"use server";

import { revalidatePath } from "next/cache";

import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reportFrequencies, reportTimezones, reportWeekdays } from "@/lib/scheduled-reports";
import { recordServerError } from "@/lib/server-diagnostics";

const path = "/dashboard/settings/reporting";
const clean = (value) => typeof value === "string" ? value.trim() : "";

export async function saveScheduledReport(values, id = null) {
  const user = await getAuthenticatedUser();
  if (user?.role !== "ADMIN") return { error: "Only an Admin can save reports." };
  if (!values || (id !== null && (typeof id !== "string" || !id))) return { error: "Invalid report." };

  const name = clean(values.name);
  const subject = clean(values.subject);
  const reportingTime = clean(values.time);
  const timezone = clean(values.timezone);
  if (!reportTimezones.includes(timezone)) return { error: "Choose a timezone from the America list." };
  if (!name || name.length > 100 || !subject || subject.length > 200 ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(reportingTime)) {
    return { error: "Enter a valid report name, subject and time." };
  }
  if (!Array.isArray(values.schedules) || !values.schedules.length ||
      !values.schedules.every((value) => reportFrequencies.includes(value)) ||
      !Array.isArray(values.days) || !values.days.every((value) => reportWeekdays.includes(value))) {
    return { error: "Choose a valid schedule and days." };
  }
  if (!Array.isArray(values.recipients) || !values.recipients.every((value) => typeof value === "string" && value) ||
      !Array.isArray(values.customRecipients)) return { error: "Choose valid recipients." };

  const recipientIds = [...new Set(values.recipients)];
  const custom = new Map();
  for (const recipient of values.customRecipients) {
    const name = clean(recipient?.name);
    const email = clean(recipient?.email).toLowerCase();
    if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: "Each custom recipient needs a name and valid email." };
    }
    custom.set(email, { name, email });
  }
  if (!recipientIds.length && !custom.size) return { error: "Add at least one recipient." };

  try {
    const result = await prisma.$transaction(async (tx) => {
      if (recipientIds.length) {
        const count = await tx.user.count({
          where: { id: { in: recipientIds }, status: "ACTIVE", role: "ADMIN", email: { not: null } },
        });
        if (count !== recipientIds.length) return { error: "A selected recipient is no longer active. Refresh the page and try again." };
      }
      const data = {
        name, subject, reportingTime, timezone,
        schedules: [...new Set(values.schedules)].map((value) => value.toUpperCase()),
        days: [...new Set(values.days)].map((value) => value.toUpperCase()),
        recipients: { create: recipientIds.map((userId) => ({ userId })) },
        customRecipients: { create: [...custom.values()] },
      };
      if (id === null) {
        await tx.scheduledReport.create({ data });
      } else {
        await tx.scheduledReportRecipient.deleteMany({ where: { reportId: id } });
        await tx.scheduledReportCustomRecipient.deleteMany({ where: { reportId: id } });
        await tx.scheduledReport.update({ where: { id }, data });
      }
      return { success: true };
    }, { isolationLevel: "Serializable" });
    if (result.error) return result;
  } catch (error) {
    if (error?.code === "P2025") return { error: "This report is no longer available." };
    if (error?.code === "P2034") return { error: "This report changed during the save. Try again." };
    recordServerError(path, "Scheduled report could not be saved");
    return { error: "Unable to save the report. Try again." };
  }

  revalidatePath(path);
  return { success: true };
}
