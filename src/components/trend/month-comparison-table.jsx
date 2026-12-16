"use client";

import TrendTableSkeleton from "@/components/trend/trend-table-skeleton";

import { hoursUrl, previousPeriod } from "@/lib/hours/client-cache";
import { useHours } from "@/lib/hours/use-hours";
import { formatHours } from "@/lib/hours/totals";
import { groupTechnicians } from "@/lib/group-technicians";

const columns = ["CM Produced", "LM Produced", "CM Worked", "CMP - LMP"];
const hoursFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function comparisonValues(current, previous) {
  const currentProduced = current?.[0];
  const previousProduced = previous?.[0];
  const difference = currentProduced == null || previousProduced == null
    ? null
    : (Math.round(currentProduced * 100) - Math.round(previousProduced * 100)) / 100;
  return [currentProduced, previousProduced, current?.[2], difference];
}

export default function MonthComparisonTable({ start, technicians }) {
  const current = useHours(hoursUrl("monthly-hours", start));
  const previous = useHours(hoursUrl("monthly-hours", previousPeriod(start, "month")));

  if (current.failed || previous.failed) {
    return (
      <div role="alert" className="mt-4 flex gap-3 text-sm text-red-700">
        Unable to load the month comparison.
        <button type="button" className="cursor-pointer underline" onClick={() => {
          if (current.failed) current.retry();
          if (previous.failed) previous.retry();
        }}>Retry</button>
      </div>
    );
  }
  if (!current.entries || !previous.entries) return <TrendTableSkeleton columns={columns.length + 1} groups={groupTechnicians(technicians)} />;
  if (!technicians.length) return <p className="mt-4 text-sm text-neutral-600">No active technicians.</p>;

  return groupTechnicians(technicians).map(({ id, name, technicians: members }) => {
    const heading = /(?:dept\.?|department)$/i.test(name) || id === "unassigned" ? name : `${name} Dept.`;

    return (
      <section key={id} className="mt-5 min-w-0 border-b border-neutral-200 pb-5 last:border-b-0">
        <h2 className="mb-4 px-3 text-lg font-semibold uppercase">{heading}</h2>
        <div tabIndex={0} role="region" aria-label={`${heading} month comparison`} className="overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:-outline-offset-2">
          <table aria-label={`${heading} current vs last month`} className="w-full min-w-max border-collapse text-left text-xs tabular-nums">
            <thead className="bg-neutral-200 text-[11px] uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">Tech</th>
                {columns.map((column) => (
                  <th key={column} scope="col" className="whitespace-nowrap px-3 py-2 text-center">{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members.map(({ id: technicianId, name: technicianName }) => (
                <tr key={technicianId} className="border-b border-neutral-100">
                  <th scope="row" className="whitespace-nowrap px-3 py-2 font-medium">{technicianName}</th>
                  {comparisonValues(current.entries[technicianId], previous.entries[technicianId]).map((value, index) => (
                    <td key={columns[index]} className="whitespace-nowrap px-3 py-2 text-center">
                      {formatHours(value, hoursFormat)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  });
}
