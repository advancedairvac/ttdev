"use client";

import LoadingOverlay from "@/components/ui/loading-overlay";
import Link from "@/components/ui/navigation-link";
import { useId, useRef, useState } from "react";

import { deleteScheduledReport, saveScheduledReport } from "@/app/dashboard/settings/reporting/actions";
import Input from "@/components/ui/input";
import { defaultReportTimezone, reportFrequencies as frequencies, reportWeekdays as weekdays } from "@/lib/scheduled-reports";
const buttonClass = "inline-flex min-h-11 cursor-pointer items-center justify-center border border-black px-4 text-xs font-semibold uppercase tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2";
const emptyReport = { name: "", subject: "", time: "", timezone: defaultReportTimezone, schedules: ["Daily"], days: [], recipients: [] };

function ExpandIcon({ open }) {
  return (
    <span aria-hidden="true" className="relative size-5 shrink-0 text-neutral-600">
      <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
      {!open && <span className="absolute inset-y-0 left-1/2 w-px bg-current" />}
    </span>
  );
}

function Checkbox({ children, ...props }) {
  return (
    <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 shrink-0 cursor-pointer accent-black disabled:cursor-not-allowed" {...props} />
      <span className="min-w-0 break-words">{children}</span>
    </label>
  );
}

function getNextSend(report) {
  const timezone = report.timezone || defaultReportTimezone;
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone, year: "numeric", month: "short", day: "numeric", weekday: "short",
  });
  const now = new Date();
  const [hour = "00", minute = "00"] = (report.time || "00:00").split(":");
  for (let offset = 0; offset <= 35; offset++) {
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    const parts = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]));
    const weekday = parts.weekday.toUpperCase();
    const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
    const todayParts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(now).map(({ type, value }) => [type, value]));
    const todayKey = `${todayParts.year}-${todayParts.month}-${todayParts.day}`;
    const reportTime = `${hour}:${minute}`;
    const nowParts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(now).map(({ type, value }) => [type, value]));
    const isPastToday = dateKey === todayKey && reportTime <= `${nowParts.hour}:${nowParts.minute}`;
    const nextDay = new Date(Date.UTC(Number(parts.year), new Date(`${parts.month} 1, ${parts.year}`).getMonth(), Number(parts.day) + 1));
    const isMonthEnd = nextDay.getUTCDate() === 1;
    const schedules = report.schedules.map((item) => item.toUpperCase());
    const selectedWeekdays = report.days.map((day) => day.toUpperCase());
    const due = (schedules.includes("DAILY") && (!selectedWeekdays.length || selectedWeekdays.includes(weekday))) ||
      (schedules.includes("WEEKLY") && weekday === (selectedWeekdays[0] || "FRI")) ||
      (schedules.includes("MONTHLY") && isMonthEnd);
    if (!due || isPastToday) continue;
    const displayDate = new Intl.DateTimeFormat("en-US", { timeZone: timezone, month: "2-digit", day: "2-digit", year: "numeric" }).format(date);
    return displayDate;
  }
  return "No upcoming send";
}

function ReportForm({ report = emptyReport, saving, onSave, onCancel, onDelete, deleting }) {
  const formId = useId();
  const [error, setError] = useState("");
  const [subject, setSubject] = useState(report.subject ?? "");
  const [schedule, setSchedule] = useState(report.schedules[0] ?? "Daily");
  const [weeklyDay, setWeeklyDay] = useState(report.days[0] ?? "Fri");
  const [recipients, setRecipients] = useState(() =>
    (report.recipients.length ? report.recipients : [{ name: "", email: "" }])
      .map((recipient, key) => ({ ...recipient, key })),
  );
  const nextKey = useRef(recipients.length);

  function updateRecipient(key, field, value) {
    setRecipients((current) => current.map((row) => row.key === key ? { ...row, [field]: value } : row));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const name = fields.get("name").trim();
    const subject = fields.get("subject").trim();
    const schedule = fields.get("schedule");
    const recipientList = recipients.map(({ name, email }) => ({ name: name.trim(), email: email.trim().toLowerCase() }))
      .filter(({ name, email }) => name || email);
    if (!name || !subject || !schedule || !recipientList.length) {
      setError("Enter a report name and subject, choose a schedule, and add at least one recipient.");
      return;
    }
    setError("");
    const result = await onSave({
      name, subject, schedules: [schedule],
      time: fields.get("time"),
      timezone: defaultReportTimezone,
      days: schedule === "Daily" ? fields.getAll("day") : schedule === "Weekly" ? [fields.get("weeklyDay")] : [],
      recipients: recipientList,
    });
    if (result.error) setError(result.error);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 border-t border-neutral-300 p-4">
      <div className="grid gap-3">
        <Input id={`${formId}-name`} name="name" label="Report Name" defaultValue={report.name} required showRequiredIndicator={false} maxLength={100} />
        <Input id={`${formId}-subject`} name="subject" label="Email Subject" value={subject} onChange={(event) => setSubject(event.target.value)} required showRequiredIndicator={false} maxLength={200} />
      </div>
      <fieldset className="min-w-0 border-t border-neutral-200 pt-2">
        <legend className="pr-2 text-xs font-semibold uppercase">Schedule</legend>
        <div className="grid gap-2">
          <Input id={`${formId}-schedule`} as="select" variant="plain" name="schedule"
            aria-label="Schedule" value={schedule} onChange={(event) => {
              setSchedule(event.target.value);
              setSubject((current) => /\{\{\s*date\s*\}\}/i.test(current) ? current : `${current.trim()} {{date}}`.trim());
            }} hideEmptyOption required>
            {frequencies.map((frequency) => <option key={frequency} value={frequency}>{frequency}</option>)}
          </Input>
          <p className="text-xs text-neutral-600">Weekly on Fridays · Monthly at the end of the month</p>
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input id={`${formId}-time`} name="time" label="Reporting Time" type="time" floatLabel defaultValue={report.time}
          className="cursor-pointer" onClick={({ currentTarget }) => currentTarget.showPicker?.()} required showRequiredIndicator={false} />
        <p className="flex min-h-[50px] items-center text-sm text-neutral-600" aria-label="Timezone">Pacific Time (US)</p>
      </div>
      {schedule === "Daily" && <fieldset className="min-w-0 border-t border-neutral-200 pt-2">
        <legend className="pr-2 text-xs font-semibold uppercase">Days</legend>
        <div className="flex flex-wrap gap-x-4">
          {weekdays.map((day) => <Checkbox key={day} name="day" value={day}
            defaultChecked={report.days.length ? report.days.some((saved) => saved.toLowerCase() === day.toLowerCase()) : true}>{day}</Checkbox>)}
        </div>
      </fieldset>}
      {schedule === "Weekly" && <fieldset className="min-w-0 border-t border-neutral-200 pt-2">
        <legend className="pr-2 text-xs font-semibold uppercase">Day</legend>
        <div className="flex flex-wrap gap-x-4">
          {weekdays.map((day) => <Checkbox key={day} name="weeklyDay" type="radio" value={day}
            checked={weeklyDay.toLowerCase() === day.toLowerCase()} onChange={() => setWeeklyDay(day)}>{day}</Checkbox>)}
        </div>
      </fieldset>}
      <fieldset className="min-w-0 border-t border-neutral-200 pt-2">
        <legend className="pr-2 text-xs font-semibold uppercase">Recipients</legend>
        <div className="grid gap-2">
          {recipients.map(({ key, name, email }, index) => (
            <div key={key} className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]">
              <Input variant="plain" aria-label={`Recipient ${index + 1} name`} placeholder="Name"
                value={name} maxLength={100} onChange={(event) => updateRecipient(key, "name", event.target.value)} />
              <Input variant="plain" aria-label={`Recipient ${index + 1} email`} placeholder="email@company.com"
                type="email" value={email} maxLength={254} onChange={(event) => updateRecipient(key, "email", event.target.value)} />
              <button type="button" aria-label={`Remove recipient ${index + 1}`} className={buttonClass}
                onClick={() => setRecipients((current) => current.filter((row) => row.key !== key))}>
                Remove
              </button>
            </div>
          ))}
          <button type="button" className={buttonClass} onClick={() => {
            const key = nextKey.current++;
            setRecipients((current) => [...current, { key, name: "", email: "" }]);
          }}>
            Add Recipient
          </button>
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving} className={`${buttonClass} bg-black text-white disabled:opacity-50`}>{saving && <LoadingOverlay label="Saving report" />}{saving ? "Saving…" : "Save"}</button>
        <button type="button" disabled={saving} className={buttonClass} onClick={onCancel}>Cancel</button>
        {onDelete && <button type="button" disabled={saving} className={`${buttonClass} border-red-700 text-red-700 disabled:opacity-50`} onClick={onDelete}>{deleting ? "Deleting…" : "Delete Report"}</button>}
      </div>
    </form>
  );
}

export default function ReportingEditor({ reports }) {
  const [open, setOpen] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const newPanel = useId();

  function toggle(id) {
    setOpen((current) => current === id ? null : id);
    setMessage("");
  }

  async function save(values, id) {
    setSaving(true);
    try {
      const result = await saveScheduledReport(values, id);
      if (result.success) {
        setOpen(null);
        setMessage(id ? "Report updated." : "Report saved.");
      }
      return result;
    } catch {
      return { error: "Unable to save the report. Try again." };
    } finally {
      setSaving(false);
    }
  }

  async function removeReport(report) {
    if (deleting || !window.confirm(`Delete “${report.name}” and its saved recipients?`)) return;
    setDeleting(true);
    setMessage("");
    try {
      const result = await deleteScheduledReport(report.id);
      if (result.success) {
        setOpen(null);
        setMessage(`“${report.name}” was deleted.`);
        window.location.reload();
      } else setMessage(result.error);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex justify-end">
        <Link href="/dashboard/settings/reporting/review" className={buttonClass}>Review Report</Link>
      </div>
      <div className="grid w-full [--page-content-width:42rem] gap-3 viewport-centered">
        <section className="border border-neutral-300 bg-white">
          <button type="button" disabled={saving} aria-expanded={open === "new"} aria-controls={open === "new" ? newPanel : undefined}
            onClick={() => toggle("new")} className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-base font-bold uppercase focus-visible:outline-2 focus-visible:-outline-offset-2">
            New Report
            <ExpandIcon open={open === "new"} />
          </button>
          {open === "new" && <div id={newPanel}><ReportForm saving={saving} onSave={(values) => save(values)} onCancel={() => setOpen(null)} /></div>}
        </section>
        <p role="status" className="text-sm text-neutral-600 empty:hidden">{message}</p>
        {reports.map((report) => (
          <section key={report.id} className="border border-neutral-300 bg-white">
            <h2>
              <button type="button" disabled={saving} aria-expanded={open === report.id} aria-controls={open === report.id ? report.id : undefined}
                onClick={() => toggle(report.id)} className="flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2">
                <span className="min-w-0">
                  <span className="block break-words text-base font-bold uppercase">{report.name}</span>
                  <span className="mt-1 block break-words text-xs text-neutral-600">{report.subject.replace(/\s*\{\{\s*date\s*\}\}/gi, ` | ${getNextSend(report)}`)}</span>
                  <span className="mt-2 block break-words text-xs tabular-nums">{report.schedules[0]} at {new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "2-digit", minute: "2-digit", hour12: true }).format(new Date(Date.UTC(2000, 0, 1, Number(report.time?.split(":")[0] ?? 0), Number(report.time?.split(":")[1] ?? 0)))).replace(" ", "")}</span>
                </span>
                <ExpandIcon open={open === report.id} />
              </button>
            </h2>
            {open === report.id && (
              <div id={report.id}>
                <ReportForm report={report} saving={saving || deleting} onSave={(values) => save(values, report.id)} onCancel={() => setOpen(null)}
                  onDelete={() => removeReport(report)} deleting={deleting} />
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
