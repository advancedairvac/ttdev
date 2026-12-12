"use client";

import { useEffect, useRef, useState } from "react";

import SvgIcon from "@/components/icons/svg-icons";
import { toDateKey } from "@/lib/date/date-key";

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const dayLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "full" });
const monthButtonClass = "inline-flex size-9 items-center justify-center hover:bg-[#f3f3f3] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black disabled:opacity-30 disabled:hover:bg-transparent";

export default function CustomDateCalendar({ id, value, min, max, onChange, selectWeek = false }) {
  const [month, setMonth] = useState(() => value.slice(0, 7));
  const selectedDay = useRef(null);

  useEffect(() => {
    selectedDay.current?.focus({ preventScroll: true });
  }, []);

  const firstDay = new Date(month + "-01T12:00:00");
  const endOfMonth = new Date(firstDay);
  endOfMonth.setMonth(endOfMonth.getMonth() + 1, 0);
  const leadingDays = selectWeek ? (firstDay.getDay() + 6) % 7 : firstDay.getDay();
  const firstWeek = new Date(firstDay);
  firstWeek.setDate(1 - leadingDays);

  function moveMonth(offset) {
    const next = new Date(firstDay);
    next.setMonth(next.getMonth() + offset);
    setMonth(toDateKey(next).slice(0, 7));
  }

  return (
    <section id={id} aria-label={selectWeek ? "Choose a week" : "Choose a date"} className="border-t border-neutral-300 bg-white">
      <div className="mx-auto w-full max-w-xs p-3">
        <div className="mb-2 flex items-center justify-between gap-1">
          <button
            type="button"
            aria-label="Previous month"
            disabled={Boolean(min && month <= min.slice(0, 7))}
            onClick={() => moveMonth(-1)}
            className={monthButtonClass}
          >
            <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 rotate-180 [&>svg]:size-full" />
          </button>
          <p aria-live="polite" className="text-center text-sm font-semibold text-[#171717]">
            {monthLabel.format(firstDay)}
          </p>
          <button
            type="button"
            aria-label="Next month"
            disabled={Boolean(max && month >= max.slice(0, 7))}
            onClick={() => moveMonth(1)}
            className={monthButtonClass}
          >
            <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 [&>svg]:size-full" />
          </button>
        </div>

        <div className="grid grid-cols-7">
          {(selectWeek ? [...weekdays.slice(1), weekdays[0]] : weekdays).map((day) => (
            <span key={day} aria-hidden="true" className="py-2 text-center text-[10px] font-medium text-[#777]">
              {day}
            </span>
          ))}
          {!selectWeek && Array.from({ length: leadingDays }, (_, index) => (
            <span key={index} aria-hidden="true" />
          ))}
          {selectWeek && Array.from({ length: Math.ceil((leadingDays + endOfMonth.getDate()) / 7) }, (_, index) => {
            const start = new Date(firstWeek);
            start.setDate(start.getDate() + index * 7);
            const end = new Date(start);
            end.setDate(end.getDate() + 6);
            const key = toDateKey(start);
            const selected = value === key;

            return (
              <button
                key={key}
                ref={selected ? selectedDay : null}
                type="button"
                aria-label={`Week of ${dayLabel.format(start)} through ${dayLabel.format(end)}`}
                aria-pressed={selected}
                disabled={Boolean((min && key < min) || (max && key > max))}
                onClick={() => onChange(key)}
                className={`col-span-7 grid h-9 grid-cols-7 items-center text-xs focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:text-neutral-400 ${selected ? "bg-black text-white" : "enabled:hover:bg-neutral-100"}`}
              >
                {Array.from({ length: 7 }, (_, dayIndex) => {
                  const day = new Date(start);
                  day.setDate(day.getDate() + dayIndex);
                  return <span key={dayIndex}>{day.getDate()}</span>;
                })}
              </button>
            );
          })}
          {!selectWeek && Array.from({ length: endOfMonth.getDate() }, (_, index) => {
            const day = index + 1;
            const date = new Date(firstDay);
            date.setDate(day);
            const key = toDateKey(date);
            const selected = value === key;
            const disabled = Boolean((min && key < min) || (max && key > max));

            return (
              <button
                key={key}
                ref={selected ? selectedDay : null}
                type="button"
                aria-label={dayLabel.format(date)}
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => onChange(key)}
                className={`mx-auto flex h-9 w-full max-w-9 items-center justify-center text-xs transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:text-[#c8c8c8] ${selected ? "bg-black text-white" : "text-[#222] enabled:hover:bg-[#eee]"}`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
