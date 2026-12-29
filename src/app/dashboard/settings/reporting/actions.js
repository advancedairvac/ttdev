"use server";

import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { revalidatePath } from "next/cache";

import { getAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reportFrequencies, reportTimezones, reportWeekdays } from "@/lib/scheduled-reports";
import { recordServerError } from "@/lib/server-diagnostics";

const path = "/dashboard/settings/reporting";
const clean = (value) => typeof value === "string" ? value.trim() : "";

export async function saveScheduledReport(values, id = null) {
  const user = await getAuthenticatedUser();
  if (!canManageWorkspace(user)) return { error: "Only an Admin or Developer can save reports." };
  if (!values || (id !== null && (typeof id !== "string" || !id))) return { error: "Invalid report." };

  const name = clean(values.name);
  const subject = clean(values.subject);
  const reportingTime = clean(values.time);
  const timezone = clean(values.timezone);
  if (!reportTimezones.includes(timezone)) return { error: "Choose Pacific USA as the timezone." };
  if (!name || name.length > 100 || !subject || subject.length > 200 ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(reportingTime)) {
    return { error: "Enter a valid report name, subject and time." };
  }
  if (!Array.isArray(values.schedules) || values.schedules.length !== 1 ||
      !values.schedules.every((value) => reportFrequencies.includes(value)) ||
      !Array.isArray(values.days) || !values.days.every((value) => reportWeekdays.includes(value))) {
    return { error: "Choose a valid schedule and days." };
  }
  if (!Array.isArray(values.recipients)) return { error: "Choose valid recipients." };
  const custom = new Map();
  for (const recipient of values.recipients) {
    const name = clean(recipient?.name);
    const email = clean(recipient?.email).toLowerCase();
    if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: "Each recipient needs a name and valid email." };
    }
    if (custom.has(email)) return { error: "Each email address can only be added once." };
    custom.set(email, { name, email });
  }
  if (!custom.size) return { error: "Add at least one recipient." };

  try {
    const result = await prisma.$transaction(async (tx) => {
      const data = {
        name, subject, reportingTime, timezone,
        schedules: [...new Set(values.schedules)].map((value) => value.toUpperCase()),
        days: [...new Set(values.days)].map((value) => value.toUpperCase()),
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

export async function deleteScheduledReport(id) {
  const user = await getAuthenticatedUser();
  if (!canManageWorkspace(user)) return { error: "Only an Admin or Developer can delete reports." };
  if (typeof id !== "string" || !id.trim()) return { error: "Invalid report." };
  try {
    await prisma.scheduledReport.delete({ where: { id } });
  } catch (error) {
    if (error?.code === "P2025") return { error: "This report is no longer available." };
    recordServerError(path, "Scheduled report could not be deleted");
    return { error: "Unable to delete the report. Try again." };
  }
  revalidatePath(path);
  return { success: true };
}
