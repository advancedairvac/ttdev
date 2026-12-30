const reportDateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "2-digit", year: "numeric", timeZone: "UTC",
});

export function resolveReportSubject(subject, date) {
  const placeholder = /\{\{\s*date\s*\}\}/gi;
  if (!/\{\{\s*date\s*\}\}/i.test(subject)) return subject;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return null;
  return subject.replace(placeholder, reportDateLabel.format(parsed));
}
