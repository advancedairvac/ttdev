import LoadingOverlay from "@/components/ui/loading-overlay";
import { useId, useRef, useState } from "react";

import EfficiencyRing from "@/components/dashboard/efficiency-ring";
import Input from "@/components/ui/input";
import { hourRows, formatHours, getEfficiency } from "@/lib/hours/totals";

const saveTimeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

function hasEntryChanges(fields, entry) {
  return fields.workStatus !== (entry.workStatus ?? "NO_DATA_RECEIVED") ||
    (fields.notes.trim() ? fields.notes : "") !== (entry.notes ?? "") ||
    hourRows.some(([key]) => (fields[key] === "" ? null : Number(fields[key])) !== (entry[key] ?? null));
}

function HoursSummary({ hoursProduced, hoursWorked, emergencyHours = 0, warrantyHours = 0, overtimeHours = 0, showExtras = false, className }) {
  return (
    <span className={className}>
      <span className="text-sm leading-tight uppercase tabular-nums">
        <strong>{formatHours(hoursProduced)} hrs<span className="hidden md:inline"> produced</span></strong> / {formatHours(hoursWorked)} hrs<span className="hidden md:inline"> worked</span>
      </span>
      <EfficiencyRing percentage={getEfficiency(hoursProduced, hoursWorked) ?? 0} />
      {showExtras && <span className="justify-self-end whitespace-nowrap text-[11px] tabular-nums sm:text-xs">
        {formatHours(emergencyHours ?? 0)}E / {formatHours(warrantyHours ?? 0)}W / {formatHours(overtimeHours ?? 0)}OT
      </span>}
    </span>
  );
}

export default function TechnicianCard({ technician, entry: savedEntry, accordionGroup, onSave, embedded = false }) {
  const entry = savedEntry ?? {};
  const fieldId = useId();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [draft, setDraft] = useState(null);
  const [workStatus, setWorkStatus] = useState(entry.workStatus ?? "NO_DATA_RECEIVED");
  const statusManuallySelected = useRef(false);
  const accordionRef = useRef(null);
  const { name, title } = technician;
  const hoursProduced = entry.hoursProduced ?? 0;
  const hoursWorked = entry.hoursWorked ?? 0;
  const canSubmit = draft !== null && hasEntryChanges(draft, entry);

  function handleFormChange(event) {
    setSaveError("");
    const { name, value, validity } = event.target;
    const fields = Object.fromEntries(new FormData(event.currentTarget));

    if (
      (name === "hoursProduced" || name === "hoursWorked") &&
      value !== "" && validity.valid &&
      workStatus === "NO_DATA_RECEIVED" && !statusManuallySelected.current
    ) {
      setWorkStatus("WORKED");
      fields.workStatus = "WORKED";
    }
    setDraft(fields);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving || !canSubmit) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setSaveError("");
    try {
      await onSave(technician.id, fields);
      setDraft(null);
      const accordion = accordionRef.current;
      if (accordion?.open) {
        if (accordion.contains(document.activeElement)) accordion.querySelector("summary")?.focus();
        accordion.open = false;
      }
    } catch (error) {
      setSaveError(error.message || "Unable to save technician hours. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <details ref={accordionRef} name={accordionGroup} className={`group/card w-full bg-white text-neutral-950 ${embedded ? "border-t border-neutral-300" : "border border-neutral-300"}`}>
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex flex-wrap items-baseline gap-x-5">
            <span className="min-w-0 break-words text-lg font-bold uppercase">{name}</span>
            {entry.notes?.trim() && <span className="text-xs uppercase underline">Note</span>}
          </span>
          <span className="text-[11px] font-medium uppercase text-neutral-600">{title || "Tech"}</span>
        </span>

        <span aria-hidden="true" className="relative size-5 justify-self-end text-neutral-600">
          <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
          <span className="absolute inset-y-0 left-1/2 w-px bg-current group-open/card:hidden" />
        </span>

        <HoursSummary
          hoursProduced={hoursProduced}
          hoursWorked={hoursWorked}
          emergencyHours={entry.emergencyHours}
          warrantyHours={entry.warrantyHours}
          overtimeHours={entry.overtimeHours}
          showExtras
          className="col-span-full grid grid-cols-[1fr_auto_1fr] items-center gap-2 group-open/card:hidden [&>span:first-child]:whitespace-nowrap"
        />
      </summary>

      <form onSubmit={handleSubmit} onChange={handleFormChange} className="border-t border-neutral-300 p-3">
        <fieldset disabled={saving} className="grid min-w-0 gap-[9px] lg:grid-cols-3">
          <Input
            as="select"
            variant="plain"
            id={`${fieldId}-work-status`}
            name="workStatus"
            aria-label="Work status"
            className="h-[50px] lg:text-xs xl:text-sm"
            hideEmptyOption
            value={workStatus}
            onChange={(event) => {
              statusManuallySelected.current = true;
              setWorkStatus(event.target.value);
            }}
          >
            <option value="NO_DATA_RECEIVED">No Data Received</option>
            <option value="WORKED">Worked</option>
            <option value="CALLED_OUT">Called Out</option>
          </Input>
          {hourRows.map(([key, label]) => (
            <Input
              key={key}
              id={`${fieldId}-${key}`}
              name={key}
              label={label}
              type="number"
              inputMode="decimal"
              min={0}
              max={9999.99}
              step={0.01}
              defaultValue={entry[key] ?? ""}
            />
          ))}
          <Input
            id={`${fieldId}-notes`}
            name="notes"
            label="Notes"
            as="textarea"
            rows={3}
            defaultValue={entry.notes ?? ""}
            wrapperClassName="lg:col-span-full"
          />
          <button
            type="submit"
            disabled={!canSubmit}
            className="mt-1 h-12 w-full cursor-pointer border border-black bg-black px-4 text-sm font-semibold uppercase tracking-wide text-white disabled:cursor-not-allowed disabled:opacity-50 sm:text-base lg:col-span-full"
          >
            {saving && <LoadingOverlay label="Saving technician hours" />}{saving ? "Saving…" : savedEntry && canSubmit ? "Update" : "Save"}
          </button>
        </fieldset>
        <p role="status" className="mt-10 break-words px-1 text-xs font-medium leading-snug text-neutral-600 empty:hidden">
          {entry.savedAt && entry.savedByName && (
            <>{entry.wasUpdated ? "Updated" : "Saved"} <time dateTime={entry.savedAt}>{saveTimeFormat.format(new Date(entry.savedAt))}</time> by {entry.savedByName}</>
          )}
        </p>
        <HoursSummary
          hoursProduced={hoursProduced}
          hoursWorked={hoursWorked}
          className="mt-2 flex items-center justify-between gap-2 px-1 [&>span:last-child]:shrink-0"
        />
        {saveError && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {saveError}
          </p>
        )}
      </form>
    </details>
  );
}
