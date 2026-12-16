export const backupVersion = 1;
export const backupFormat = "tech-tracker-backup";
export const maxBackupBytes = 20 * 1024 * 1024;

export const backupSections = [
  ["departments", "Departments"],
  ["users", "Users"],
  ["dailyHours", "Daily hours"],
  ["reports", "Reporting schedules"],
  ["recipients", "Report recipients"],
  ["customRecipients", "Custom recipients"],
];

const rowKey = {
  departments: ({ id }) => id,
  users: ({ id }) => id,
  dailyHours: ({ technicianId, date }) => JSON.stringify([technicianId, date]),
  reports: ({ id }) => id,
  recipients: ({ reportId, userId }) => JSON.stringify([reportId, userId]),
  customRecipients: ({ reportId, email }) => JSON.stringify([reportId, email]),
};

const string = (value) => typeof value === "string" && value.trim().length > 0;
const nullableText = (value) => value === null || typeof value === "string";
const isoDate = (value) => typeof value === "string" && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString() === value;
const hours = (value) => value === null || (typeof value === "string" && /^-?\d{1,4}(\.\d{1,2})?$/.test(value));
const email = (value) => typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const enumList = (values, allowed) => Array.isArray(values) && new Set(values).size === values.length &&
  values.every((value) => allowed.includes(value));
const timezone = (value) => {
  if (!string(value)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

const validRow = {
  departments: (r) => [r.id, r.name, r.nameKey].every(string),
  users: (r) => string(r.id) && string(r.name) && (email(r.email) || (r.role === "TECHNICIAN" && r.email === null)) && nullableText(r.title) &&
    nullableText(r.username) && (r.departmentId === null || string(r.departmentId)) &&
    ["ADMIN", "TECHNICIAN", "DEVELOPER"].includes(r.role) &&
    ["ACTIVE", "INVITED", "TERMINATED", "LEAVE"].includes(r.status),
  dailyHours: (r) => string(r.technicianId) && isoDate(r.date) && r.date.endsWith("T00:00:00.000Z") &&
    [r.hoursProduced, r.hoursWorked, r.emergencyHours, r.warrantyHours, r.overtimeHours].every(hours) &&
    ["NO_DATA_RECEIVED", "WORKED", "CALLED_OUT"].includes(r.workStatus) &&
    nullableText(r.notes) && nullableText(r.savedByName) && (r.savedAt === null || isoDate(r.savedAt)) &&
    typeof r.wasUpdated === "boolean",
  reports: (r) => string(r.id) && string(r.name) && r.name.length <= 100 &&
    string(r.subject) && r.subject.length <= 200 &&
    enumList(r.schedules, ["DAILY", "WEEKLY", "MONTHLY"]) && r.schedules.length > 0 &&
    enumList(r.days, ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]) &&
    typeof r.reportingTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.reportingTime) && timezone(r.timezone),
  recipients: (r) => string(r.reportId) && string(r.userId),
  customRecipients: (r) => string(r.reportId) && email(r.email) && string(r.name) && r.name.length <= 100,
};

export function validateBackup(backup) {
  if (backup?.format !== backupFormat || backup.version !== backupVersion || !isoDate(backup.exportedAt)) {
    return "Choose a supported Tech Tracker backup file.";
  }
  for (const [section, label] of backupSections) {
    const rows = backup.data?.[section];
    if (!Array.isArray(rows)) return `${label} is missing from the backup.`;
    const keys = new Set();
    for (const [index, row] of rows.entries()) {
      if (!row || typeof row !== "object" || !validRow[section](row)) return `${label} row ${index + 1} is invalid.`;
      const key = rowKey[section](row);
      if (keys.has(key)) return `${label} row ${index + 1} repeats a record key.`;
      keys.add(key);
    }
  }
  return null;
}

export function previewBackup(incoming, current) {
  const currentKeys = Object.fromEntries(backupSections.map(([section]) =>
    [section, new Map(current[section].map((row) => [rowKey[section](row), row]))]));
  const exists = (section, key) => currentKeys[section].has(key) || incomingKeys[section].has(key);
  const incomingKeys = Object.fromEntries(backupSections.map(([section]) =>
    [section, new Set(incoming[section].map(rowKey[section]))]));
  const owners = Object.fromEntries([
    ["departmentName", ["departments", "nameKey"]], ["email", ["users", "email"]], ["username", ["users", "username"]],
  ].map(([key, [section, field]]) => {
    const result = new Map();
    for (const row of [...current[section], ...incoming[section]]) {
      if (row[field] === null) continue;
      if (!result.has(row[field])) result.set(row[field], new Set());
      result.get(row[field]).add(row.id);
    }
    return [key, result];
  }));
  const clashes = (field, value) => (owners[field].get(value)?.size ?? 0) > 1;
  const conflicts = {
    departments: (r) => clashes("departmentName", r.nameKey),
    users: (r) => clashes("email", r.email) || clashes("username", r.username) ||
      (r.departmentId !== null && !exists("departments", r.departmentId)),
    dailyHours: (r) => !exists("users", r.technicianId),
    reports: () => false,
    recipients: (r) => !exists("reports", r.reportId) || !exists("users", r.userId),
    customRecipients: (r) => !exists("reports", r.reportId),
  };

  return backupSections.map(([section, label]) => {
    const counts = { label, added: 0, updated: 0, unchanged: 0, conflicts: 0 };
    for (const row of incoming[section]) {
      const existing = currentKeys[section].get(rowKey[section](row));
      if (conflicts[section](row)) counts.conflicts++;
      else if (!existing) counts.added++;
      else if (Object.keys(existing).some((key) => JSON.stringify(row[key]) !== JSON.stringify(existing[key]))) counts.updated++;
      else counts.unchanged++;
    }
    return counts;
  });
}
