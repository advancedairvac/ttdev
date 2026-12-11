"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import SvgIcon from "@/components/icons/svg-icons";
import CustomDateCalendar from "@/components/ui/custom-date-calendar";
import { toDateKey } from "@/lib/date/date-key";

const dateLabel = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "2-digit",
  year: "numeric",
});
const firstDate = "0001-01-01";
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

export default function DateNavigation({ value, onChange }) {
  const today = useSyncExternalStore(subscribeToToday, getToday, () => "");
  const [internalDate, setInternalDate] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const card = useRef(null);
  const trigger = useRef(null);
  const calendarId = useId();

  const selectedDate = value || internalDate;
  const date = today && selectedDate && selectedDate <= today ? selectedDate : today;
  const displayDate = date ? dateLabel.format(new Date(date + "T12:00:00")) : "—";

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

  function stepDay(amount) {
    const next = new Date(date + "T12:00:00");
    next.setDate(next.getDate() + amount);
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
          aria-label="Previous day"
          className={arrowClass}
          disabled={!date || date === firstDate}
          onClick={() => stepDay(-1)}
        >
          <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 rotate-180 [&>svg]:size-full" />
        </button>

        <button
          ref={trigger}
          type="button"
          aria-label={date ? `Choose date. Selected date is ${displayDate}` : "Choose date"}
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
          aria-label="Next day"
          className={arrowClass}
          disabled={!date || date >= today}
          onClick={() => stepDay(1)}
        >
          <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 [&>svg]:size-full" />
        </button>
      </div>

      {calendarOpen && (
        <CustomDateCalendar
          id={calendarId}
          value={date}
          min={firstDate}
          max={today}
          onChange={(next) => {
            selectDate(next);
            closeCalendar();
          }}
        />
      )}
    </div>
  );
}
