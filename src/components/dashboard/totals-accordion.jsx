import EfficiencyRing from "@/components/dashboard/efficiency-ring";
import { hourRows, formatHours, getEfficiency } from "@/lib/hours/totals";
const decimalHours = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export default function TotalsAccordion({ totals = {} }) {
  const { hoursProduced, hoursWorked, emergencyHours, warrantyHours, overtimeHours, topTechnician } = totals;
  const efficiency = getEfficiency(hoursProduced, hoursWorked);

  return (
    <details className="group w-full border border-neutral-300 bg-white text-neutral-950">
      <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto_1fr] items-start gap-y-4 px-4 py-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col gap-0.5">
          <span className="text-base font-bold uppercase">Totals</span>
          <span className="text-[11px] font-medium uppercase text-neutral-600">
            All techs<span className="hidden group-open:inline"> / All dept.</span>
          </span>
        </span>

        <span className="justify-self-center group-open:hidden">
          <EfficiencyRing percentage={efficiency} />
        </span>

        <span aria-hidden="true" className="col-start-3 justify-self-end text-xl font-light leading-none">
          <span className="group-open:hidden">+</span>
          <span className="hidden group-open:inline">−</span>
        </span>

        <span className="col-span-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-[11px] tabular-nums group-open:hidden sm:text-xs">
          <span className="whitespace-nowrap">
            <strong>{formatHours(hoursProduced)} hrs</strong> / {formatHours(hoursWorked)} hrs
          </span>
          <span aria-hidden="true">•</span>
          <span className="justify-self-end whitespace-nowrap">
            {formatHours(emergencyHours)}E / {formatHours(warrantyHours)}W / {formatHours(overtimeHours)}OT
          </span>
        </span>
      </summary>

      <div className="px-3">
        <dl className="divide-y divide-neutral-300 border-y border-neutral-300">
          {hourRows.map(([key, label]) => (
            <div key={key} className="flex flex-col-reverse gap-0.5 px-1 py-3">
              <dt className="text-[11px] font-medium uppercase text-neutral-600">{label}</dt>
              <dd className="text-lg font-bold leading-tight tabular-nums">{formatHours(totals[key], decimalHours)}</dd>
            </div>
          ))}
          <div className="flex flex-col-reverse gap-0.5 px-1 py-3">
            <dt className="text-[11px] font-medium uppercase text-neutral-600">Top producing tech</dt>
            <dd className="break-words text-lg font-bold uppercase leading-tight">{topTechnician || "—"}</dd>
          </div>
        </dl>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-1 py-3 text-[11px] tabular-nums sm:text-xs">
          <span className="whitespace-nowrap">
            <strong>{formatHours(hoursProduced)} hrs</strong> / {formatHours(hoursWorked)} hrs
          </span>
          <EfficiencyRing percentage={efficiency} />
          <span className="justify-self-end whitespace-nowrap">
            {formatHours(emergencyHours)}E / {formatHours(warrantyHours)}W / {formatHours(overtimeHours)}OT
          </span>
        </div>
      </div>
    </details>
  );
}
