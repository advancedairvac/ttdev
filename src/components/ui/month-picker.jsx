"use client";

import { useEffect, useRef, useState } from "react";

import SvgIcon from "@/components/icons/svg-icons";

const shortMonthFormat = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const monthOnlyFormat = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const arrowClass = "flex size-11 items-center justify-center hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

export function formatMonthPair(current) {
  const previous = new Date(current);
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  const first = previous.getUTCFullYear() === current.getUTCFullYear()
    ? monthOnlyFormat.format(previous)
    : shortMonthFormat.format(previous);
  return `${first}/${shortMonthFormat.format(current)}`;
}

export default function MonthPicker({ id, value, max, onChange, comparison }) {
  const [year, setYear] = useState(() => Number(value.slice(0, 4)));
  const selectedMonth = useRef(null);

  useEffect(() => {
    selectedMonth.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section id={id} aria-label={comparison ? "Choose two consecutive months" : "Choose a month"} className="border-t border-neutral-300">
      <div className={`mx-auto w-full p-3 ${comparison ? "max-w-lg" : "max-w-xs"}`}>
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Previous year" className={arrowClass} disabled={year <= 1} onClick={() => setYear(year - 1)}>
            <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 rotate-180 [&>svg]:size-full" />
          </button>
          <span aria-live="polite" className="text-sm font-semibold">{year}</span>
          <button type="button" aria-label="Next year" className={arrowClass} disabled={year >= Number(max.slice(0, 4))} onClick={() => setYear(year + 1)}>
            <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 [&>svg]:size-full" />
          </button>
        </div>
        <div className={`grid gap-1 ${comparison ? "grid-cols-2 md:grid-cols-3" : "grid-cols-3"}`}>
          {Array.from({ length: 12 }, (_, index) => {
            const date = `${String(year).padStart(4, "0")}-${String(index + 1).padStart(2, "0")}-01`;
            const selected = date === value;
            const month = new Date(date + "T00:00:00Z");

            return (
              <button
                key={date}
                ref={selected ? selectedMonth : null}
                type="button"
                aria-pressed={selected}
                disabled={date > max}
                onClick={() => onChange(date)}
                className={`min-h-11 px-1 text-xs font-medium uppercase focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:text-neutral-400 ${selected ? "bg-black text-white" : "enabled:hover:bg-neutral-100"}`}
              >
                {comparison ? formatMonthPair(month) : shortMonthFormat.format(month)}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
