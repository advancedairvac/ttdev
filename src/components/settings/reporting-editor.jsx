"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";

import { saveScheduledReport } from "@/app/dashboard/settings/reporting/actions";
import Input from "@/components/ui/input";
import { reportFrequencies as frequencies, reportWeekdays as weekdays } from "@/lib/scheduled-reports";
const buttonClass = "inline-flex min-h-11 cursor-pointer items-center justify-center border border-black px-4 text-xs font-semibold uppercase tracking-wide focus-visible:outline-2 focus-visible:outline-offset-2";
const emptyReport = { name: "", subject: "", time: "", timezone: "UTC", schedules: ["Daily"], days: [], recipients: [], customRecipients: [] };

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

function ReportForm({ report = emptyReport, recipients, timezones, saving, onSave, onCancel }) {
  const formId = useId();
  const [selected, setSelected] = useState(() => report.recipients.filter((id) => recipients.some((recipient) => recipient.id === id)));
  const [error, setError] = useState("");
  const [customRecipients, setCustomRecipients] = useState(report.customRecipients);
  const [customName, setCustomName] = useState("");
  const [customEmail, setCustomEmail] = useState("");
  const [customError, setCustomError] = useState("");
  const customFields = useRef(null);

  function setRecipient(id, enabled) {
    setSelected((current) => enabled ? [...current, id] : current.filter((value) => value !== id));
    setError("");
  }

  function addCustomRecipient() {
    const name = customName.trim();
    const email = customEmail.trim().toLowerCase();
    const emailInput = customFields.current?.querySelector('input[type="email"]');
    if (!name || !email || !emailInput?.validity.valid) {
      setCustomError("Enter a name and valid email address.");
      return;
    }
    if (customRecipients.some((recipient) => recipient.email === email)) {
      setCustomError("This email has already been added.");
      return;
    }
    setCustomRecipients((current) => [...current, { name, email }]);
    setCustomName("");
    setCustomEmail("");
    setCustomError("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const name = fields.get("name").trim();
    const subject = fields.get("subject").trim();
    const schedules = fields.getAll("schedule");
    if (customName.trim() || customEmail.trim()) {
      setCustomError("Click Add to include this recipient before saving.");
      return;
    }
    if (!name || !subject || !schedules.length || (!selected.length && !customRecipients.length)) {
      setError("Enter a report name and subject, choose a schedule, and add at least one recipient.");
      return;
    }
    setError("");
    const result = await onSave({
      name, subject, schedules,
      time: fields.get("time"),
      timezone: fields.get("timezone"),
      days: fields.getAll("day"),
      recipients: selected,
      customRecipients,
    });
    if (result.error) setError(result.error);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 border-t border-neutral-300 p-4">
      <div className="grid gap-3">
        <Input id={`${formId}-name`} name="name" label="Report Name" defaultValue={report.name} required showRequiredIndicator={false} maxLength={100} />
        <Input id={`${formId}-subject`} name="subject" label="Email Subject" defaultValue={report.subject} required showRequiredIndicator={false} maxLength={200} />
      </div>
      <fieldset className="min-w-0 border-t border-neutral-200 pt-2">
        <legend className="pr-2 text-xs font-semibold uppercase">Schedule</legend>
        <div className="flex flex-wrap items-center gap-x-5">
          {frequencies.map((frequency) => (
            <Checkbox key={frequency} name="schedule" value={frequency} defaultChecked={report.schedules.includes(frequency)}>{frequency}</Checkbox>
          ))}
          <p className="text-xs text-neutral-600">Weekly on Fridays · Monthly at the end of the month</p>
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input id={`${formId}-time`} name="time" label="Reporting Time" type="time" floatLabel defaultValue={report.time}
          className="cursor-pointer" onClick={({ currentTarget }) => currentTarget.showPicker?.()} required showRequiredIndicator={false} />
        <Input id={`${formId}-timezone`} as="select" name="timezone" label="Timezone" floatLabel hideEmptyOption defaultValue={report.timezone} required showRequiredIndicator={false}>
          {timezones.map((timezone) => <option key={timezone} value={timezone}>{timezone.replaceAll("_", " ")}</option>)}
        </Input>
      </div>
      <fieldset className="min-w-0 border-t border-neutral-200 pt-2">
        <legend className="pr-2 text-xs font-semibold uppercase">Days</legend>
        <div className="flex flex-wrap gap-x-4">
          {weekdays.map((day) => (
            <Checkbox key={day} name="day" value={day} defaultChecked={report.days.includes(day)}>{day}</Checkbox>
          ))}
        </div>
      </fieldset>
      <fieldset className="min-w-0 border-t border-neutral-200 pt-2">
        <legend className="pr-2 text-xs font-semibold uppercase">Recipients</legend>
        <div className="grid grid-cols-2 gap-x-3">
          {recipients.map(({ id, name }) => (
            <Checkbox key={id} checked={selected.includes(id)} onChange={(event) => setRecipient(id, event.target.checked)}>
              {name}
            </Checkbox>
          ))}
        </div>
      </fieldset>
      <fieldset className="min-w-0 border-t border-neutral-200 pt-2">
        <legend className="pr-2 text-xs font-semibold uppercase">Custom Recipients</legend>
        <div ref={customFields} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]" onKeyDown={(event) => {
          if (event.key !== "Enter" || event.target.tagName !== "INPUT") return;
          event.preventDefault();
          addCustomRecipient();
        }}>
          <Input id={`${formId}-custom-name`} label="Name" value={customName} maxLength={100}
            onChange={(event) => { setCustomName(event.target.value); setCustomError(""); }} />
          <Input id={`${formId}-custom-email`} label="Email" type="email" value={customEmail} maxLength={254}
            onChange={(event) => { setCustomEmail(event.target.value); setCustomError(""); }} />
          <button type="button" className={buttonClass} onClick={addCustomRecipient}>Add</button>
        </div>
        {customError && <p role="alert" className="mt-2 text-sm text-red-700">{customError}</p>}
        {customRecipients.length > 0 && (
          <ul className="mt-2 divide-y divide-neutral-200 text-sm">
            {customRecipients.map(({ name, email }) => (
              <li key={email} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 break-words">{name} <span className="text-xs text-neutral-600">{email}</span></span>
                <button type="button" aria-label={`Remove ${name}`} className="cursor-pointer text-xs underline"
                  onClick={() => setCustomRecipients((current) => current.filter((recipient) => recipient.email !== email))}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving} className={`${buttonClass} bg-black text-white disabled:opacity-50`}>{saving ? "Saving…" : "Save"}</button>
        <button type="button" disabled={saving} className={buttonClass} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function ReportingEditor({ reports, recipients, timezones }) {
  const [open, setOpen] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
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

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex justify-end">
        <Link href="/dashboard/settings/reporting/review" className={buttonClass}>Review Report</Link>
      </div>
      <div className="grid w-full max-w-[42rem] gap-3 lg:mx-auto">
        <section className="border border-neutral-300 bg-white">
          <button type="button" disabled={saving} aria-expanded={open === "new"} aria-controls={open === "new" ? newPanel : undefined}
            onClick={() => toggle("new")} className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-base font-bold uppercase focus-visible:outline-2 focus-visible:-outline-offset-2">
            New Report
            <ExpandIcon open={open === "new"} />
          </button>
          {open === "new" && <div id={newPanel}><ReportForm recipients={recipients} timezones={timezones} saving={saving} onSave={(values) => save(values)} onCancel={() => setOpen(null)} /></div>}
        </section>
        <p role="status" className="text-sm text-neutral-600 empty:hidden">{message}</p>
        {reports.map((report) => (
          <section key={report.id} className="border border-neutral-300 bg-white">
            <h2>
              <button type="button" disabled={saving} aria-expanded={open === report.id} aria-controls={open === report.id ? report.id : undefined}
                onClick={() => toggle(report.id)} className="flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2">
                <span className="min-w-0">
                  <span className="block break-words text-lg font-bold uppercase">{report.name}</span>
                  <span className="mt-1 block break-words text-xs text-neutral-600">{report.subject}</span>
                  <span className="mt-2 block break-words text-xs tabular-nums">{report.schedules.join(", ")} / {report.time} / {report.timezone}</span>
                </span>
                <ExpandIcon open={open === report.id} />
              </button>
            </h2>
            {open === report.id && (
              <div id={report.id}>
                <ReportForm report={report} recipients={recipients} timezones={timezones} saving={saving} onSave={(values) => save(values, report.id)} onCancel={() => setOpen(null)} />
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
