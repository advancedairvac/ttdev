"use client";

import { useEffect, useState } from "react";

import EfficiencyRing from "@/components/dashboard/efficiency-ring";
import SvgIcon from "@/components/icons/svg-icons";
import TrendTableSkeleton from "@/components/trend/trend-table-skeleton";
import { groupTechnicians } from "@/lib/group-technicians";
import { formatHours, getEfficiency, hourRows } from "@/lib/hours/totals";

const decimals = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: "UTC" });
const labels = ["Produced", "Worked", "Emergency", "Warranty", "Overtime"];
const headers = ["Status", "Tech", "Produced", "Worked", "Diff.", "Emer.", "Warr.", "OT", "Notes"];
const hours = (value) => formatHours(value, decimals);

function summarize(technicians, entries) {
  const totals = hourRows.map(([key]) => technicians.reduce((sum, { id }) =>
    sum + Math.round((entries[id]?.[key] ?? 0) * 100), 0) / 100);
  let top = null;
  let callouts = 0;
  let missing = 0;
  for (const technician of technicians) {
    const entry = entries[technician.id];
    if (!entry || entry.workStatus === "NO_DATA_RECEIVED") missing++;
    if (entry?.workStatus === "CALLED_OUT") callouts++;
    if (entry?.hoursProduced > (top?.produced ?? 0)) top = { name: technician.name, produced: entry.hoursProduced };
  }
  return { totals, top, callouts, missing };
}

export default function DailyReport({ date, technicians }) {
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const groups = groupTechnicians(technicians);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/dashboard/technician-hours?date=${encodeURIComponent(date)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Daily hours request failed");
        const result = await response.json();
        if (!controller.signal.aborted) setEntries(result.entries);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }

    load();
    return () => controller.abort();
  }, [date, attempt]);

  const { totals, top, callouts, missing } = entries ? summarize(technicians, entries) : {};
  const header = (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-4 pb-3">
      <p className="text-xs font-medium text-neutral-600"><strong className="text-black">Tech Tracker</strong> / Daily Report</p>
      <div data-report-efficiency className="col-start-2 row-start-1 justify-self-end sm:row-span-2 sm:self-end">
        <EfficiencyRing percentage={totals && getEfficiency(totals[0], totals[1])} reportSize />
      </div>
      <div data-report-summary className="col-span-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-neutral-600 sm:col-span-1 sm:gap-x-3">
        <SvgIcon name="calendar" className="inline-flex size-5 shrink-0 [&>svg]:size-full" />
        <time dateTime={date} className="text-sm font-semibold uppercase">{dateLabel.format(new Date(date + "T00:00:00Z"))}</time>
        <span aria-hidden="true">/</span>
        <p className="text-xs text-neutral-700">Day Status <strong>OPEN</strong> <span aria-hidden="true">|</span> Missing entries: {missing ?? "…"}</p>
      </div>
    </div>
  );

  if (error) return (
    <>
    {header}
    <div role="alert" className="flex gap-3 text-sm text-red-700">
      Unable to load the daily report.
      <button type="button" className="cursor-pointer underline" onClick={() => {
        setError(false);
        setAttempt((current) => current + 1);
      }}>Retry</button>
    </div>
    </>
  );
  if (!entries) return <>{header}<TrendTableSkeleton columns={headers.length} groups={groups} /></>;

  const metrics = [
    ...labels.map((label, index) => [label, hours(totals[index])]),
    ["Callouts", hours(callouts)],
    ["Top producing tech", top?.name ?? "—"],
  ];

  return (
    <>
      {header}
      <dl className="grid divide-y divide-neutral-200 border border-neutral-300 bg-white px-3 lg:grid-cols-[repeat(6,minmax(0,1fr))_minmax(0,1.8fr)] lg:divide-x lg:divide-y-0 lg:px-0 lg:py-3">
        {metrics.map(([label, value]) => (
          <div key={label} className="flex min-w-0 flex-col-reverse justify-end gap-1 px-2 py-3 lg:px-4 lg:py-4">
            <dt className="text-[10px] font-medium uppercase text-neutral-600">{label}</dt>
            <dd className="break-words text-lg font-bold leading-tight uppercase tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {groups.map(({ id, name, technicians: members }) => {
        const heading = id === "unassigned" || /\b(?:dept\.?|department)$/i.test(name) ? name : `${name} Dept.`;
        const ranked = members.toSorted((first, second) =>
          (entries[second.id]?.hoursProduced ?? -1) - (entries[first.id]?.hoursProduced ?? -1));

        return (
          <section key={id} className="mt-5 min-w-0">
            <h2 className="mb-6 px-3 text-lg font-semibold uppercase">{heading}</h2>
            <div tabIndex={0} role="region" aria-label={`${heading} daily report`} className="overflow-x-auto pb-2 focus-visible:outline-2">
              <table className="w-full min-w-[46rem] border-collapse text-left text-xs tabular-nums">
                <thead className="bg-neutral-300 text-[11px] uppercase">
                  <tr>{headers.map((label, index) => <th key={label} scope="col" className={`whitespace-nowrap px-3 py-2 ${index >= 2 && index <= 7 ? "text-center" : ""}`}>{label}</th>)}</tr>
                </thead>
                <tbody>
                  {ranked.map(({ id: technicianId, name: technicianName }) => {
                    const entry = entries[technicianId];
                    const status = entry?.workStatus === "WORKED" ? "Worked" : entry?.workStatus === "CALLED_OUT" ? "Called Out" : "No Data";
                    const produced = entry?.hoursProduced;
                    const worked = entry?.hoursWorked;
                    const difference = produced == null || worked == null ? null : (Math.round(produced * 100) - Math.round(worked * 100)) / 100;
                    const values = [produced, worked, difference, entry?.emergencyHours, entry?.warrantyHours, entry?.overtimeHours];
                    return (
                      <tr key={technicianId} className="border-b border-neutral-200 align-top">
                        <td className="whitespace-nowrap px-3 py-2">{status}</td>
                        <th scope="row" className="whitespace-nowrap px-3 py-2 font-medium">{technicianName}</th>
                        {values.map((value, index) => <td key={headers[index + 2]} className="px-3 py-2 text-center">{hours(value)}</td>)}
                        <td className="w-1/4 whitespace-pre-wrap [overflow-wrap:anywhere] px-3 py-2">{entry?.notes?.trim() ? entry.notes : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </>
  );
}
