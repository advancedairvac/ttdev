"use client";

import { Suspense, use, useEffect, useState } from "react";

import DashboardHoursSkeleton from "@/components/dashboard/dashboard-hours-skeleton";
import TechnicianCard from "@/components/dashboard/technician-card";
import TotalsAccordion from "@/components/dashboard/totals-accordion";
import DateNavigation, { useToday } from "@/components/ui/date-navigation";
import { getEfficiency, hourRows } from "@/lib/hours/totals";

const endpoint = "/api/dashboard/technician-hours";

function rankTechnicians(users, entries) {
  const efficiencyFor = ({ id }) => {
    const entry = entries[id];
    return getEfficiency(entry?.hoursProduced, entry?.hoursWorked) ?? -1;
  };

  return users.toSorted((first, second) => efficiencyFor(second) - efficiencyFor(first));
}

function getHoursTotals(entries, groups) {
  const totals = Object.fromEntries(hourRows.map(([key]) => [key, 0]));
  let highest = 0;

  for (const { users } of groups) {
    for (const { id, name } of users) {
      const entry = entries[id];
      if (!entry) continue;

      for (const [key] of hourRows) {
        const hours = entry[key];
        if (Number.isFinite(hours)) {
          totals[key] += Math.round(hours * 100);
        }
      }

      if (entry.hoursProduced > highest) {
        highest = entry.hoursProduced;
        totals.topTechnician = name;
      }
    }
  }

  for (const [key] of hourRows) {
    totals[key] /= 100;
  }
  return totals;
}

export default function DashboardHours({ groupsPromise }) {
  const today = useToday();
  const [selected, setSelected] = useState("");
  const date = selected && selected <= today ? selected : today;

  return (
    <div className="flex w-full max-w-[42rem] flex-col gap-3">
      <DateNavigation value={date} onChange={setSelected} />
      <Suspense fallback={<DashboardHoursSkeleton />}>
        <DashboardRoster date={date} groupsPromise={groupsPromise} />
      </Suspense>
    </div>
  );
}

function DashboardRoster({ date, groupsPromise }) {
  const groups = use(groupsPromise);
  return <DailyHours key={date} date={date} groups={groups} />;
}

function DailyHours({ date, groups }) {
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`${endpoint}?date=${encodeURIComponent(date)}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load technician hours.");
        const result = await response.json();
        if (!controller.signal.aborted) setEntries(result.entries);
      } catch {
        if (!controller.signal.aborted) setError("Unable to load hours for this date.");
      }
    }

    load();
    return () => controller.abort();
  }, [date, attempt]);

  async function saveEntry(technicianId, fields) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fields, technicianId, date }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.entry) {
      throw new Error(result?.error ?? "Unable to save technician hours. Try again.");
    }
    setEntries((current) => ({ ...current, [technicianId]: result.entry }));
  }

  if (!entries && !error) return <DashboardHoursSkeleton groups={groups} />;

  return (
    <>
      {entries && <TotalsAccordion totals={getHoursTotals(entries, groups)} />}
      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            className="underline"
            onClick={() => {
              setError("");
              setAttempt((current) => current + 1);
            }}
          >
            Retry
          </button>
        </div>
      )}
      {entries && groups.map(({ id, name, users }) => (
        <section key={id} aria-labelledby={id + "-heading"} className="mt-7">
          <h2 id={id + "-heading"} className="mb-4 px-4 text-lg font-semibold uppercase">
            {id === "unassigned" || /\b(?:Dept\.?|Department)$/i.test(name) ? name : name + " Dept."}
          </h2>
          <ul className="grid gap-2">
            {rankTechnicians(users, entries).map((technician) => (
              <li key={technician.id}>
                <TechnicianCard
                  technician={technician}
                  entry={entries[technician.id]}
                  onSave={saveEntry}
                  accordionGroup="dashboard-technicians"
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
