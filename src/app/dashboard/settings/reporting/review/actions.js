"use server";

import { canManageWorkspace } from "@/lib/workspace-permissions.mjs";
import { getAuthenticatedUser } from "@/lib/auth";
import { deliverReportEmail } from "@/lib/report-email";

export async function sendReportEmail(payload) {
  const user = await getAuthenticatedUser();
  if (!canManageWorkspace(user)) return { error: "Only an Admin or Developer can send reports." };

  const { email, subject, title, date, period, dayStatus, efficiency, summary, tables } = payload ?? {};
  const text = (value, max) => typeof value === "string" && value.length <= max;
  const cells = (values, max) => Array.isArray(values) && values.length <= max && values.every((value) => text(value, 5000));
  if (!text(email, 254) || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ||
      !text(subject, 200) || !subject.trim() || /[\r\n]/.test(subject) ||
      !["Daily Report", "Weekly Report", "Monthly Report"].includes(title) ||
      !text(date, 10) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !text(period, 500) ||
      !text(dayStatus, 200) || !text(efficiency, 24) ||
      !Array.isArray(summary) || summary.length > 16 || !summary.every((metric) =>
        metric && text(metric.label, 100) && text(metric.value, 200)) ||
      !Array.isArray(tables) || !tables.length || tables.length > 100 ||
      !tables.every((table) => table && text(table.heading, 200) && cells(table.headers, 20) &&
        table.headers.length && Array.isArray(table.rows) && table.rows.length <= 500 &&
        table.rows.every((row) => cells(row, 20) && row.length === table.headers.length))) {
    return { error: "Check the recipient, subject and report, then try again." };
  }

  return deliverReportEmail(payload);
}
