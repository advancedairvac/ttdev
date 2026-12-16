export const defaultReportTimezone = "America/Phoenix";
export const reportTimezones = [defaultReportTimezone, ...Intl.supportedValuesOf("timeZone")
  .filter((zone) => zone.startsWith("America/") && zone !== defaultReportTimezone)];

export function resolveReportTimezone(zone) {
  return reportTimezones.includes(zone) ? zone : defaultReportTimezone;
}
export const reportFrequencies = ["Daily", "Weekly", "Monthly"];
export const reportWeekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function toReportCard(report) {
  return {
    id: report.id,
    name: report.name,
    subject: report.subject,
    time: report.reportingTime,
    timezone: resolveReportTimezone(report.timezone),
    schedules: reportFrequencies.filter((value) => report.schedules.includes(value.toUpperCase())),
    days: reportWeekdays.filter((value) => report.days.includes(value.toUpperCase())),
    recipients: report.recipients.map(({ userId }) => userId),
    customRecipients: report.customRecipients.map(({ name, email }) => ({ name, email })),
  };
}
