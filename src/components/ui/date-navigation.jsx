"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import SvgIcon from "@/components/icons/svg-icons";
import CustomDateCalendar from "@/components/ui/custom-date-calendar";
import MonthPicker from "@/components/ui/month-picker";
import { datePeriodStart, toDateKey } from "@/lib/date/date-key";

const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "2-digit",
  year: "numeric",
});
const firstDate = "0001-01-01";
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const arrowClass =
  "flex size-11 items-center justify-center hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

function getToday() {
  return toDateKey(new Date());
}

function subscribeToToday(notify) {
  const timer = window.setInterval(notify, 30_000);
  window.addEventListener("focus", notify);

  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", notify);
  };
}

export function useToday() {
  return useSyncExternalStore(subscribeToToday, getToday, () => "");
}

export default function DateNavigation({ value, onChange, unit = "day", showWeekday = false }) {
  const today = useToday();
  const [internalDate, setInternalDate] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const card = useRef(null);
  const trigger = useRef(null);
  const calendarId = useId();

  const selectedDate = value || internalDate;
  const date = datePeriodStart(today && selectedDate && selectedDate <= today ? selectedDate : today, unit);
  const currentPeriod = datePeriodStart(today, unit);
  const first = date ? new Date(date + "T12:00:00") : null;
  const last = first && new Date(first);
  if (unit === "week" && last) last.setDate(last.getDate() + 6);
  const displayDate = !first ? "-" : unit === "month" ? monthLabel.format(first)
    : unit === "week" ? dateLabel.formatRange(first, last) : showWeekday
      ? new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(first) + " – " + dateLabel.format(first)
      : dateLabel.format(first);

  useEffect(() => {
    if (!calendarOpen) return;

    function closeOnOutsidePress(event) {
      if (!card.current?.contains(event.target)) setCalendarOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [calendarOpen]);

  function closeCalendar() {
    setCalendarOpen(false);
    trigger.current?.focus();
  }

  function selectDate(next) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(next) || next < firstDate || next > getToday()) return;

    setInternalDate(next);
    onChange?.(next);
  }

  function stepPeriod(amount) {
    const next = new Date(date + "T12:00:00");
    if (unit === "month") next.setMonth(next.getMonth() + amount);
    else next.setDate(next.getDate() + amount * (unit === "week" ? 7 : 1));
    selectDate(toDateKey(next));
    setCalendarOpen(false);
  }

  return (
    <div
      ref={card}
      className="w-full border border-neutral-300 bg-white"
      onKeyDown={(event) => {
        if (calendarOpen && event.key === "Escape") {
          event.stopPropagation();
          closeCalendar();
        }
      }}
    >
      <div
        role="group"
        aria-label="Date navigation"
        className="grid min-h-11 w-full grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center"
      >
        <button
          type="button"
          aria-label={`Previous ${unit}`}
          className={arrowClass}
          disabled={!date || date === firstDate}
          onClick={() => stepPeriod(-1)}
        >
          <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 rotate-180 [&>svg]:size-full" />
        </button>

        <button
          ref={trigger}
          type="button"
          aria-label={date ? `Choose ${unit}. Selected: ${displayDate}` : `Choose ${unit}`}
          aria-expanded={calendarOpen}
          aria-controls={calendarOpen ? calendarId : undefined}
          disabled={!date}
          onClick={() => setCalendarOpen((open) => !open)}
          className="flex min-h-11 items-center justify-center gap-2 px-1 text-xs font-medium uppercase hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black sm:gap-3 sm:text-sm"
        >
          <SvgIcon name="calendar" className="inline-flex size-5 shrink-0 [&>svg]:size-full" />
          <time dateTime={date || undefined} aria-live="polite">{displayDate}</time>
        </button>

        <button
          type="button"
          aria-label={`Next ${unit}`}
          className={arrowClass}
          disabled={!date || date >= currentPeriod}
          onClick={() => stepPeriod(1)}
        >
          <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 [&>svg]:size-full" />
        </button>
      </div>

      {calendarOpen && date && unit === "month" && (
        <MonthPicker id={calendarId} value={date} max={today} onChange={(next) => {
          selectDate(next);
          closeCalendar();
        }} />
      )}
      {calendarOpen && date && unit !== "month" && (
        <CustomDateCalendar
          id={calendarId}
          value={date}
          min={firstDate}
          max={today}
          selectWeek={unit === "week"}
          onChange={(next) => {
            selectDate(next);
            closeCalendar();
          }}
        />
      )}
    </div>
  );
}
