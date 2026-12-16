import { resolveReportTimezone } from "./scheduled-reports.js";

const minute = 60_000;
export const day = 86_400_000;

export function dueReportRuns(report, now) {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: resolveReportTimezone(report.timezone), year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short",
  });
  const runs = new Map();
  const currentMinute = Math.floor(now.getTime() / minute) * minute;

  for (let offset = 9; offset >= 0; offset--) {
    const tick = currentMinute - offset * minute;
    if (tick + minute <= report.updatedAt.getTime()) continue;
    const parts = Object.fromEntries(formatter.formatToParts(tick).map(({ type, value }) => [type, value]));
    if (report.reportingTime !== `${parts.hour}:${parts.minute}`) continue;

    const date = `${parts.year}-${parts.month}-${parts.day}`;
    const end = new Date(`${date}T00:00:00Z`);
    const weekday = parts.weekday.toUpperCase();
    const monthEnds = new Date(end.getTime() + day).getUTCDate() === 1;
    const due = {
      DAILY: !report.days.length || report.days.includes(weekday),
      WEEKLY: weekday === "FRI",
      MONTHLY: monthEnds,
    };

    for (const frequency of report.schedules.filter((value) => due[value])) {
      const start = frequency === "MONTHLY" ? new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1))
        : frequency === "WEEKLY" ? new Date(end.getTime() - 4 * day) : end;
      runs.set(`${frequency}/${date}`, { frequency, date, start, end });
    }
  }
  return [...runs.values()];
}
