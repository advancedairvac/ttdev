import { groupTechnicians } from "@/lib/group-technicians";
import { formatHours, getEfficiency, hourRows } from "@/lib/hours/totals";
import { prisma } from "@/lib/prisma";
import { day } from "@/lib/report-schedule";

const decimals = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: "UTC" });
const weekDay = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "numeric", day: "numeric", timeZone: "UTC" });
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const hours = (value) => formatHours(value, decimals);
const trendHours = (value) => value == null ? "No Data" : hours(value);
const sum = (values) => values.reduce((total, value) => total + Math.round((value ?? 0) * 100), 0) / 100;

export async function loadScheduledReport({ frequency, date, start, end }) {
  const [technicians, records] = await Promise.all([
    prisma.user.findMany({
      where: { status: "ACTIVE", role: "TECHNICIAN" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, department: { select: { id: true, name: true } } },
    }),
    prisma.technicianDailyHours.findMany({
      where: { date: { gte: start, lte: end }, technician: { status: "ACTIVE", role: "TECHNICIAN" } },
      select: { technicianId: true, date: true, workStatus: true, notes: true,
        hoursProduced: true, hoursWorked: true, emergencyHours: true, warrantyHours: true, overtimeHours: true },
    }),
  ]);

  const byTechnician = new Map();
  for (const record of records) {
    for (const [key] of hourRows) record[key] = record[key] === null ? null : Number(record[key]);
    if (!byTechnician.has(record.technicianId)) byTechnician.set(record.technicianId, []);
    byTechnician.get(record.technicianId).push(record);
  }
  const daily = frequency === "DAILY";
  const weekly = frequency === "WEEKLY";
  const days = weekly ? Array.from({ length: 5 }, (_, index) => new Date(start.getTime() + index * day)) : [];
  const headers = daily ? ["Status", "Tech", "Produced", "Worked", "Diff.", "Emer.", "Warr.", "OT", "Notes"]
    : weekly ? ["Tech", ...days.map((value) => weekDay.format(value).replace(",", "")), "Total"]
      : ["Tech", "Produced", "APH", "Worked", "AWH"];

  const tables = groupTechnicians(technicians).map(({ id, name, technicians: members }) => {
    const heading = id === "unassigned" || /\b(?:dept\.?|department)$/i.test(name) ? name : `${name} Dept.`;
    const ranked = daily ? members.toSorted((a, b) =>
      (byTechnician.get(b.id)?.[0]?.hoursProduced ?? -1) - (byTechnician.get(a.id)?.[0]?.hoursProduced ?? -1)) : members;
    const rows = ranked.map((member) => {
      const entries = byTechnician.get(member.id) ?? [];
      if (daily) {
        const entry = entries[0];
        const status = { WORKED: "Worked", CALLED_OUT: "Called Out" }[entry?.workStatus] ?? "No Data";
        const produced = entry?.hoursProduced;
        const worked = entry?.hoursWorked;
        const diff = produced == null || worked == null ? null : sum([produced, -worked]);
        return [status, member.name, ...[produced, worked, diff, entry?.emergencyHours,
          entry?.warrantyHours, entry?.overtimeHours].map(hours), entry?.notes?.trim() || "-"];
      }
      if (weekly) {
        const values = days.map((value) => entries.find((entry) => +entry.date === +value)?.hoursProduced);
        return [member.name, ...values.map(trendHours), hours(sum(values))];
      }
      const values = ["hoursProduced", "hoursWorked"].flatMap((key) => {
        const numbers = entries.map((entry) => entry[key]).filter((value) => value != null);
        return numbers.length ? [sum(numbers), sum(numbers) / numbers.length] : [null, null];
      });
      return [member.name, ...values.map(trendHours)];
    });
    return { heading, headers, rows };
  });

  const totals = hourRows.map(([key]) => sum(records.map((entry) => entry[key])));
  const top = technicians.reduce((best, tech) => {
    const produced = byTechnician.get(tech.id)?.[0]?.hoursProduced ?? 0;
    return produced > best.produced ? { name: tech.name, produced } : best;
  }, { name: "-", produced: 0 });
  const missing = technicians.filter(({ id }) => {
    const status = byTechnician.get(id)?.[0]?.workStatus;
    return !status || status === "NO_DATA_RECEIVED";
  }).length;
  const efficiency = getEfficiency(totals[0], totals[1]);
  const metrics = ["Produced", "Worked", "Emergency", "Warranty", "Overtime"].map((label, index) =>
    ({ label, value: hours(totals[index]) }));
  const callouts = records.filter((entry) => entry.workStatus === "CALLED_OUT").length;

  return {
    title: `${frequency[0]}${frequency.slice(1).toLowerCase()} Report`,
    date,
    period: daily ? dateLabel.format(start) : weekly
      ? dateLabel.formatRange(start, new Date(start.getTime() + 6 * day)) : monthLabel.format(start),
    dayStatus: daily ? `Day Status OPEN | Missing entries: ${missing}` : "",
    efficiency: daily ? efficiency == null ? "—" : `${Math.round(efficiency)}%` : "",
    summary: daily ? [...metrics, { label: "Callouts", value: hours(callouts) },
      { label: "Top producing tech", value: top.name }] : [],
    tables: tables.length ? tables : [{ heading: "No active technicians", headers, rows: [] }],
  };
}
