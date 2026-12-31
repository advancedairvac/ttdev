import EfficiencyRing from "@/components/dashboard/efficiency-ring";
import { formatHours, getEfficiency } from "@/lib/hours/totals";

export default function DepartmentAccordion({ name, totals, children }) {
  const { hoursProduced = 0, hoursWorked = 0, emergencyHours = 0, warrantyHours = 0, overtimeHours = 0 } = totals;
  return (
    <details
      name="dashboard-departments"
      className="group/dept w-full border border-neutral-300 bg-white text-neutral-950"
      onToggle={(event) => {
        if (event.target === event.currentTarget && !event.currentTarget.open) {
          event.currentTarget.querySelectorAll("details[open]").forEach((child) => { child.open = false; });
        }
      }}
    >
      <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto_1fr] items-start gap-y-4 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col gap-0.5">
          <span className="text-lg font-semibold uppercase">{name}</span>
          <span className="text-[11px] font-medium uppercase text-neutral-600">Totals</span>
        </span>
        <span className="justify-self-center group-open/dept:hidden">
          <EfficiencyRing percentage={getEfficiency(hoursProduced, hoursWorked) ?? 0} largeOnDesktop />
        </span>
        <span aria-hidden="true" className="relative col-start-3 size-5 justify-self-end text-neutral-600">
          <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
          <span className="absolute inset-y-0 left-1/2 w-px bg-current group-open/dept:hidden" />
        </span>
        <span className="col-span-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[11px] uppercase tabular-nums group-open/dept:hidden sm:text-xs">
          <span className="whitespace-nowrap"><strong>{formatHours(hoursProduced)} hrs<span className="hidden md:inline"> produced</span></strong> / {formatHours(hoursWorked)} hrs<span className="hidden md:inline"> worked</span></span>
          <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
          <span className="justify-self-end whitespace-nowrap">{formatHours(emergencyHours)}E / {formatHours(warrantyHours)}W / {formatHours(overtimeHours)}OT</span>
        </span>
      </summary>
      <div className="px-3 pb-2">{children}</div>
    </details>
  );
}
