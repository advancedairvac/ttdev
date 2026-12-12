"use client";

import { useEffect, useState } from "react";
import TrendTableSkeleton from "@/components/trend/trend-table-skeleton";

import { groupTechnicians } from "@/lib/group-technicians";

const dayFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "numeric", day: "numeric", timeZone: "UTC" });
const hoursFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function getWeekDays(start) {
  return Array.from({ length: 5 }, (_, index) => {
    const date = new Date(start + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + index);
    return { key: date.toISOString().slice(0, 10), day: dayFormat.format(date), label: dateFormat.format(date) };
  });
}

function getRowHours(days, technicianId, hoursByDay) {
  const hours = days.map(({ key }) => hoursByDay.get(`${technicianId}:${key}`));
  const total = hours.reduce((sum, value) => sum + Math.round((value ?? 0) * 100), 0) / 100;
  return { hours, total };
}

export default function WeekTable({ start, technicians }) {
  const [entries, setEntries] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/dashboard/weekly-hours?start=${encodeURIComponent(start)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Weekly hours request failed");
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
        Unable to load weekly hours.
        <button type="button" className="cursor-pointer underline" onClick={() => {
          setFailed(false);
          setAttempt((current) => current + 1);
        }}>Retry</button>
      </div>
    );
  }
  if (!entries) return <TrendTableSkeleton columns={7} groups={groupTechnicians(technicians)} />;
  if (!technicians.length) return <p className="mt-4 text-sm text-neutral-600">No active technicians.</p>;

  const days = getWeekDays(start);
  const hoursByDay = new Map(entries.map((entry) => [`${entry.technicianId}:${entry.date}`, entry.hoursProduced]));

  return groupTechnicians(technicians).map(({ id, name, technicians: members }) => {
    const heading = /(?:dept\.?|department)$/i.test(name) || id === "unassigned" ? name : `${name} Dept.`;

    return (
      <section key={id} className="mt-5 min-w-0 border-b border-neutral-200 pb-5 last:border-b-0">
        <h2 className="mb-4 px-3 text-lg font-semibold uppercase">{heading}</h2>
        <div tabIndex={0} role="region" aria-label={`${heading} weekly hours`} className="overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:-outline-offset-2">
          <table aria-label={`${heading} hours produced`} className="w-full min-w-max border-collapse text-left text-xs tabular-nums">
            <thead className="bg-neutral-200 text-[11px] uppercase">
              <tr>
                <th scope="col" className="px-3 py-2">Tech</th>
                {days.map(({ key, day, label }) => (
                  <th scope="col" key={key} className="whitespace-nowrap px-3 py-2 text-center">
                    {day} <span className="font-normal">{label}</span>
                  </th>
                ))}
                <th scope="col" className="px-3 py-2 text-center">Total</th>
              </tr>
            </thead>
            <tbody>
              {members.map(({ id: technicianId, name: technicianName }) => {
                const { hours, total } = getRowHours(days, technicianId, hoursByDay);
                return (
                  <tr key={technicianId} className="border-b border-neutral-100">
                    <th scope="row" className="whitespace-nowrap px-3 py-2 font-medium">{technicianName}</th>
                    {hours.map((value, index) => (
                      <td key={days[index].key} className="whitespace-nowrap px-3 py-2 text-center">
                        {value == null ? "No Data" : hoursFormat.format(value)}
                      </td>
                    ))}
                    <td className="px-3 py-2 text-center font-bold">{hoursFormat.format(total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    );
  });
}
