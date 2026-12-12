"use client";

import { useEffect, useState } from "react";
import TrendTableSkeleton from "@/components/trend/trend-table-skeleton";

import { groupTechnicians } from "@/lib/group-technicians";

const columns = ["Produced", "APH", "Worked", "AWH"];
const hoursFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function MonthTable({ start, technicians }) {
  const [entries, setEntries] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/dashboard/monthly-hours?start=${encodeURIComponent(start)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Monthly hours request failed");
        const result = await response.json();
        if (!controller.signal.aborted) setEntries(result.entries);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    load();
    return () => controller.abort();
  }, [start, attempt]);

  if (failed) {
    return (
      <div role="alert" className="mt-4 flex gap-3 text-sm text-red-700">
        Unable to load monthly hours.
        <button type="button" className="cursor-pointer underline" onClick={() => {
          setFailed(false);
          setAttempt((current) => current + 1);
        }}>Retry</button>
      </div>
    );
  }
  if (!entries) return <TrendTableSkeleton columns={columns.length + 1} groups={groupTechnicians(technicians)} />;
  if (!technicians.length) return <p className="mt-4 text-sm text-neutral-600">No active technicians.</p>;

  return groupTechnicians(technicians).map(({ id, name, technicians: members }) => {
    const heading = /(?:dept\.?|department)$/i.test(name) || id === "unassigned" ? name : `${name} Dept.`;

    return (
      <section key={id} className="mt-5 min-w-0 border-b border-neutral-200 pb-5 last:border-b-0">
        <h2 className="mb-4 px-3 text-lg font-semibold uppercase">{heading}</h2>
        <div tabIndex={0} role="region" aria-label={`${heading} monthly hours`} className="overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:-outline-offset-2">
          <table aria-label={`${heading} monthly technician hours`} className="w-full min-w-max border-collapse text-left text-xs tabular-nums">
            <thead className="bg-neutral-200 text-[11px] uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">Tech</th>
                {columns.map((column) => (
                  <th key={column} scope="col" className="px-3 py-2 text-center">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members.map(({ id: technicianId, name: technicianName }) => (
                <tr key={technicianId} className="border-b border-neutral-100">
                  <th scope="row" className="whitespace-nowrap px-3 py-2 font-medium">{technicianName}</th>
                  {columns.map((column, index) => {
                    const value = entries[technicianId]?.[index];
                    return (
                      <td key={column} className="whitespace-nowrap px-3 py-2 text-center">
                        {value == null ? "No Data" : hoursFormat.format(value)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  });
}
