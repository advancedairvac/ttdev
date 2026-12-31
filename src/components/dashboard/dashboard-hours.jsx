"use client";

import { Suspense, use, useState } from "react";

import { PageLoadingDiamond } from "@/components/ui/diamond-progress";
import TechnicianCard from "@/components/dashboard/technician-card";
import DepartmentAccordion from "@/components/dashboard/department-accordion";
import TotalsAccordion from "@/components/dashboard/totals-accordion";
import DateNavigation, { useToday } from "@/components/ui/date-navigation";
import { hoursUrl, invalidateHours, updateHoursOptimistically } from "@/lib/hours/client-cache";
import { useHours } from "@/lib/hours/use-hours";
import { getEfficiency, hourRows } from "@/lib/hours/totals";

const endpoint = "/api/dashboard/technician-hours";

function rankTechnicians(users, entries) {
  const efficiencyFor = ({ id }) => {
    const entry = entries[id];
    return getEfficiency(entry?.hoursProduced, entry?.hoursWorked) ?? -1;
  };

  return users.toSorted((first, second) => efficiencyFor(second) - efficiencyFor(first) ||
    first.name.localeCompare(second.name, undefined, { sensitivity: "base" }));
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
  const url = hoursUrl("technician-hours", date);
  const hours = useHours(url);

  return (
    <div className="flex w-full [--page-content-width:42rem] flex-col gap-3 viewport-centered">
      <DateNavigation value={date} onChange={setSelected} showWeekday />
      <Suspense fallback={<PageLoadingDiamond label="Loading dashboard hours" />}>
        <DashboardRoster key={date} date={date} url={url} hours={hours} groupsPromise={groupsPromise} />
      </Suspense>
    </div>
  );
}

function DashboardRoster({ date, url, hours: { entries, failed, retry }, groupsPromise }) {
  const groups = use(groupsPromise);

  async function saveEntry(technicianId, fields) {
    const optimisticEntry = {
      ...Object.fromEntries(Object.entries(fields).filter(([key]) => key.startsWith("hours")).map(([key, value]) => [key, value === "" ? null : Number(value)])),
      workStatus: fields.workStatus,
      notes: fields.notes?.trim() || null,
      savedAt: new Date().toISOString(),
      savedByName: "You",
      wasUpdated: Boolean(entries?.[technicianId]),
    };
    const rollback = updateHoursOptimistically(url, technicianId, optimisticEntry);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, technicianId, date }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.entry) {
        throw new Error(result?.error ?? "Unable to save technician hours. Try again.");
      }
      invalidateHours(url, technicianId, result.entry);
    } catch (error) {
      rollback();
      throw error;
    }
  }

  if (!entries && !failed) return <PageLoadingDiamond label="Loading dashboard hours" />;

  return (
    <>
      {entries && <TotalsAccordion totals={getHoursTotals(entries, groups)} />}
      {failed && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-700">
          <span>Unable to load hours for this date.</span>
          <button
            type="button"
            className="underline"
            onClick={retry}
          >
            Retry
          </button>
        </div>
      )}
      {entries && groups.map(({ id, name, users }) => (
        <DepartmentAccordion key={id}
          name={id === "unassigned" || /\b(?:Dept\.?|Department)$/i.test(name) ? name : name + " Dept."}
          totals={getHoursTotals(entries, [{ users }])}
        >
          <ul className="grid">
            {rankTechnicians(users, entries).map((technician) => (
              <li key={technician.id}>
                <TechnicianCard
                  technician={technician}
                  entry={entries[technician.id]}
                  onSave={saveEntry}
                  accordionGroup="dashboard-technicians"
                  embedded
                />
              </li>
            ))}
          </ul>
        </DepartmentAccordion>
      ))}
    </>
  );
}
