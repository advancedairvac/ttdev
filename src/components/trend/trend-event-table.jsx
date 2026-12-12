"use client";

import { Fragment, useEffect, useState } from "react";
import TrendTableSkeleton from "@/components/trend/trend-table-skeleton";

import { groupTechnicians } from "@/lib/group-technicians";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short", month: "2-digit", day: "2-digit", year: "2-digit", timeZone: "UTC",
});
const hoursFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rowGrid = "grid grid-cols-[minmax(0,1fr)_minmax(6rem,40%)] items-center";

export default function TrendEventTable({ query, label, callouts, technicians }) {
  const [entries, setEntries] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/dashboard/trend-events?${query}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Trend report request failed");
        const result = await response.json();
        if (!controller.signal.aborted) setEntries(result.entries);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    load();
    return () => controller.abort();
  }, [query, attempt]);

  if (failed) {
    return (
      <div role="alert" className="mt-4 flex gap-3 text-sm text-red-700">
        Unable to load trend results.
        <button type="button" className="cursor-pointer underline" onClick={() => {
          setFailed(false);
          setAttempt((current) => current + 1);
        }}>Retry</button>
      </div>
    );
  }
  if (!entries) return <TrendTableSkeleton columns={2} groups={groupTechnicians(technicians)} summary />;

  const byTechnician = new Map();
  for (const entry of entries) {
    if (!byTechnician.has(entry.technicianId)) byTechnician.set(entry.technicianId, []);
    byTechnician.get(entry.technicianId).push(entry);
  }
  const matches = technicians.filter(({ id }) => byTechnician.has(id));
  if (!matches.length) return <p className="mt-4 text-sm text-neutral-600">No matching {label.toLowerCase()}.</p>;

  const formatTotal = (cents) => callouts ? String(cents / 100) : hoursFormat.format(cents / 100);

  return groupTechnicians(matches).map(({ id, name, technicians: members }) => {
    const heading = /(?:dept\.?|department)$/i.test(name) || id === "unassigned" ? name : `${name} Dept.`;
    const rows = members.map((member) => {
      const details = byTechnician.get(member.id);
      return { ...member, details, total: details.reduce((sum, entry) => sum + Math.round(entry.amount * 100), 0) };
    }).sort((first, second) => second.total - first.total);
    const total = rows.reduce((sum, row) => sum + row.total, 0);

    return (
      <section key={id} className="mt-5 min-w-0 border-b border-neutral-200 pb-5 last:border-b-0">
        <div className={`${rowGrid} mb-4 px-3`}>
          <h2 className="text-lg font-semibold uppercase">{heading}</h2>
          <span className="text-center text-xs tabular-nums" aria-label={`Department total: ${formatTotal(total)}`}>{formatTotal(total)}</span>
        </div>
        <table aria-label={`${heading} ${label}`} className="w-full table-fixed border-collapse text-left text-xs tabular-nums">
          <thead className="bg-neutral-200 text-[11px] uppercase">
            <tr>
              <th scope="col" className="w-3/5 px-3 py-2">Tech</th>
              <th scope="col" className="px-3 py-2 text-center">{label}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ id: technicianId, name: technicianName, details, total: technicianTotal }) => {
              const open = expanded === technicianId;
              const detailsId = `trend-details-${technicianId}`;
              return (
                <Fragment key={technicianId}>
                  <tr className="border-b border-neutral-100">
                    <td colSpan={2} className="p-0">
                      <button type="button" aria-expanded={open} aria-controls={open ? detailsId : undefined}
                        className={`${rowGrid} w-full cursor-pointer px-3 py-2.5 text-left hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2`}
                        onClick={() => setExpanded(open ? null : technicianId)}>
                        <span className="break-words">{technicianName}</span>
                        <span className="relative text-center underline">
                          {formatTotal(technicianTotal)}
                          {open && <span aria-hidden="true" className="absolute right-0 no-underline">×</span>}
                        </span>
                      </button>
                    </td>
                  </tr>
                  {open && (
                    <tr id={detailsId} className="border-b border-neutral-100">
                      <td colSpan={2} className="p-0">
                        <ul aria-label={`Dates for ${technicianName}`} className="divide-y divide-neutral-100">
                          {details.map(({ date, amount }) => (
                            <li key={date} className={`${rowGrid} px-3 py-2.5`}>
                              <time dateTime={date}>{dateFormat.format(new Date(date + "T00:00:00Z")).replace(",", "")}</time>
                              <span className="text-center">{callouts ? "Called Out" : `${hoursFormat.format(amount)} hrs`}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </section>
    );
  });
}
