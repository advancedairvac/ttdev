import { useId } from "react";

import EfficiencyRing from "@/components/dashboard/efficiency-ring";
import Input from "@/components/ui/input";
import { hourRows, formatHours, getEfficiency } from "@/lib/hours/totals";

export default function TechnicianCard({ technician, entry = {} }) {
  const fieldId = useId();
  const { name, title = "Tech" } = technician;
  const { hoursProduced, hoursWorked, notes } = entry;

  return (
    <details className="group w-full border border-neutral-300 bg-white text-neutral-950">
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="break-words text-sm font-bold uppercase sm:text-base">{name}</span>
          <span className="text-[11px] font-medium uppercase text-neutral-600">{title}</span>
        </span>

        <span aria-hidden="true" className="justify-self-end text-xl font-light leading-none">
          <span className="group-open:hidden">+</span>
          <span className="hidden group-open:inline">−</span>
        </span>

        <span className="self-center text-[11px] uppercase tabular-nums sm:text-xs">
          <strong>{formatHours(hoursProduced)} hrs produced</strong> / {formatHours(hoursWorked)} hrs worked
        </span>
        <EfficiencyRing percentage={getEfficiency(hoursProduced, hoursWorked)} />
      </summary>

      <div className="grid gap-[9px] border-t border-neutral-300 p-3">
        {hourRows.map(([key, label]) => (
          <Input
            key={key}
            id={`${fieldId}-${key}`}
            name={key}
            label={label}
            type="number"
            inputMode="decimal"
            min={0}
            step={0.01}
            defaultValue={entry[key]}
          />
        ))}
        <Input id={`${fieldId}-notes`} name="notes" label="Notes" as="textarea" rows={3} defaultValue={notes} />
      </div>
    </details>
  );
}
