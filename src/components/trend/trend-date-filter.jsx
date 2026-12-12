"use client";

import { Suspense, use, useId, useRef, useState } from "react";

import SvgIcon from "@/components/icons/svg-icons";
import CustomDateCalendar from "@/components/ui/custom-date-calendar";
import { useToday } from "@/components/ui/date-navigation";
import Input from "@/components/ui/input";
import MonthPicker, { formatMonthPair } from "@/components/ui/month-picker";
import PageTagline from "@/components/ui/page-tagline";
import WeekTable from "@/components/trend/week-table";
import MonthTable from "@/components/trend/month-table";
import MonthComparisonTable from "@/components/trend/month-comparison-table";
import TrendEventTable from "@/components/trend/trend-event-table";
import TrendTableSkeleton from "@/components/trend/trend-table-skeleton";

const reportOptions = [
  ["week", "Week"],
  ["month", "Month"],
  ["comparison", "Current vs Last Month"],
  ["callouts", "Callouts"],
  ["emergency", "Emergency Hours"],
  ["warranty", "Warranty Hours"],
  ["overtime", "Overtime Hours"],
];

const reportTaglines = {
  week: "Men produce, boys consume.",
  month: "Make haste slowly.",
  comparison: "Beware of little expenses:\na small leak will sink a\ngreat ship.",
  callouts: "Sloth [like rust] consumes\nfaster than labour wears:\nthe used key is always\nbright.",
  emergency: "What you would seem to be, be really.",
  warranty: "Seek virtue, and of that\npossest, to Providence resign\nthe rest.",
  overtime: "Content makes poor men\nrich; Discontent makes rich\nmen poor.",
};

const filterPeriods = [
  ["day", "Selected Day"],
  ["week", "Week [Mon–Sun]"],
  ["month-to-date", "Month to Date"],
  ["quarter-to-date", "Quarter to Date"],
  ["year-to-date", "Year to Date"],
  ["custom", "Custom Range"],
];
const dayMs = 86_400_000;
const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

function filterRange(day, period, range) {
  if (period === "custom") return range;
  const start = new Date(day);
  const end = new Date(day);
  if (period === "week") end.setUTCDate(end.getUTCDate() + 6);
  if (period.endsWith("-to-date")) start.setUTCDate(1);
  if (period === "year-to-date") start.setUTCMonth(0);
  if (period === "quarter-to-date") start.setUTCMonth(Math.floor(start.getUTCMonth() / 3) * 3);
  return [start, end].map((date) => date.toISOString().slice(0, 10));
}

function formatFilterRange(day, period, range) {
  if (period === "day") return dateFormat.format(day);
  const dates = filterRange(day, period, range);
  if (dates.length < 2) return dates.length ? "Select end date" : "Select start date";
  return dates.map((date) => dateFormat.format(new Date(date + "T00:00:00Z"))).join(" - ");
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <Input as="select" variant="plain" aria-label={label} className="cursor-pointer uppercase" hideEmptyOption value={value}
      onChange={(event) => onChange(event.target.value)}>
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </Input>
  );
}

const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const arrowClass = "flex size-11 items-center justify-center hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

function periodStart(today, monthly, offset = 0) {
  const start = new Date(today + "T00:00:00Z");

  if (monthly) {
    start.setUTCDate(1);
    start.setUTCMonth(start.getUTCMonth() + offset);
  } else {
    const daysSinceMonday = (start.getUTCDay() + 6) % 7;
    start.setUTCDate(start.getUTCDate() - daysSinceMonday + offset * 7);
  }
  return start;
}

function formatPeriod(start, report, monthly) {
  if (monthly) {
    return report === "comparison" ? formatMonthPair(start) : monthFormat.format(start);
  }

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const startYear = start.getUTCFullYear() === end.getUTCFullYear() ? "" : `, ${start.getUTCFullYear()}`;
  return `Week of ${dayFormat.format(start)}${startYear} - ${dayFormat.format(end)}, ${end.getUTCFullYear()}`;
}

export default function TrendDateFilter({ techniciansPromise }) {
  const today = useToday();
  const [report, setReport] = useState("week");
  const [offset, setOffset] = useState(0);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [filterPeriod, setFilterPeriod] = useState("week");
  const [department, setDepartment] = useState("all");
  const [technician, setTechnician] = useState("all");
  const [range, setRange] = useState([]);
  const calendarId = useId();
  const trigger = useRef(null);
  const monthly = report === "month" || report === "comparison";
  const hasReportFilters = ["callouts", "emergency", "warranty", "overtime"].includes(report);
  const daily = hasReportFilters && filterPeriod !== "week";
  const custom = hasReportFilters && filterPeriod === "custom";
  const automaticRange = daily && filterPeriod.endsWith("-to-date");
  const step = monthly ? "month" : daily ? "day" : "week";
  const start = today
    ? daily ? new Date(Date.parse(today + "T00:00:00Z") + (automaticRange ? 0 : offset) * dayMs) : periodStart(today, monthly, offset)
    : null;
  const periodLabel = start ? (daily ? formatFilterRange(start, filterPeriod, range) : formatPeriod(start, report, monthly)) : "-";
  const [filterStart, filterEnd] = hasReportFilters && start ? filterRange(start, filterPeriod, range) : [];
  const eventQuery = filterStart && filterEnd ? new URLSearchParams({
    report,
    start: filterStart,
    end: filterEnd,
    ...(department === "all" ? {} : { department }),
    ...(technician === "all" ? {} : { technician }),
  }).toString() : null;

  function closeCalendar() {
    setCalendarOpen(false);
    trigger.current?.focus();
  }

  function selectPeriod(date) {
    if (custom) {
      if (range.length !== 1) {
        setRange([date]);
      } else {
        setRange([range[0], date].sort());
        closeCalendar();
      }
      return;
    }
    if (daily) {
      setOffset(Math.min((Date.parse(date) - Date.parse(today)) / dayMs, 0));
      closeCalendar();
      return;
    }
    const current = periodStart(today, monthly);
    const selected = periodStart(date, monthly);
    const difference = monthly
      ? (selected.getUTCFullYear() - current.getUTCFullYear()) * 12 + selected.getUTCMonth() - current.getUTCMonth()
      : (selected - current) / (7 * dayMs);
    setOffset(Math.min(difference, 0));
    closeCalendar();
  }

  return (
    <div className={`flex w-full min-w-0 flex-col gap-3 ${report === "week" || monthly ? "max-w-[60rem]" : "max-w-[42rem]"}`}>
      <PageTagline>{reportTaglines[report]}</PageTagline>
      <div className="w-full max-w-[42rem] border border-neutral-300 bg-white" onKeyDown={(event) => {
        if (calendarOpen && event.key === "Escape") closeCalendar();
      }}>
        <div
          role="group"
          aria-label="Trend date navigation"
          className="grid min-h-11 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center"
        >
          <button
            type="button"
            aria-label={`Previous ${step}`}
            className={arrowClass}
            disabled={!today || custom || automaticRange}
            onClick={() => {
              setOffset((current) => current - 1);
              setCalendarOpen(false);
            }}
          >
            <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 rotate-180 [&>svg]:size-full" />
          </button>
          {automaticRange ? (
            <span className="flex min-h-11 items-center justify-center gap-2 px-1 py-2 text-center text-xs font-medium uppercase sm:text-sm">
              <SvgIcon name="calendar" className="inline-flex size-5 shrink-0 [&>svg]:size-full" />
              <span aria-live="polite">{periodLabel}</span>
            </span>
          ) : (
          <button
            ref={trigger}
            type="button"
            aria-expanded={calendarOpen}
            aria-controls={calendarOpen ? calendarId : undefined}
            disabled={!start}
            onClick={() => setCalendarOpen((open) => !open)}
            className="flex min-h-11 items-center justify-center gap-2 px-1 py-2 text-center text-xs font-medium uppercase hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black sm:text-sm"
          >
            <SvgIcon name="calendar" className="inline-flex size-5 shrink-0 [&>svg]:size-full" />
            <span aria-live="polite">{periodLabel}</span>
          </button>
          )}
          <button
            type="button"
            aria-label={`Next ${step}`}
            className={arrowClass}
            disabled={!today || offset === 0 || custom || automaticRange}
            onClick={() => {
              setOffset((current) => Math.min(current + 1, 0));
              setCalendarOpen(false);
            }}
          >
            <SvgIcon name="chevronRight" className="inline-flex h-3 w-2 [&>svg]:size-full" />
          </button>
        </div>
        {calendarOpen && start && monthly && (
          <MonthPicker id={calendarId} value={start.toISOString().slice(0, 10)} max={today} onChange={selectPeriod} comparison={report === "comparison"} />
        )}
        {calendarOpen && start && !monthly && !automaticRange && (
          <CustomDateCalendar
            id={calendarId}
            value={(custom && range[0]) || start.toISOString().slice(0, 10)}
            min="0001-01-01"
            max={today}
            selectWeek={!daily}
            onChange={selectPeriod}
          />
        )}
      </div>
      <div className="w-full max-w-[42rem]">
        <Input
          as="select"
          variant="plain"
          name="trendReport"
          aria-label="Trend report"
          className="cursor-pointer uppercase"
          hideEmptyOption
          value={report}
          onChange={(event) => {
            setReport(event.target.value);
            setOffset(0);
            setCalendarOpen(false);
          }}
        >
          {reportOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Input>
      </div>
      {hasReportFilters && (
        <FilterSelect label="Report period" value={filterPeriod} options={filterPeriods} onChange={(period) => {
          setFilterPeriod(period);
          setOffset(0);
          setRange([]);
          setCalendarOpen(period === "custom");
        }} />
      )}
      <Suspense fallback={<TrendTableSkeleton columns={report === "week" ? 7 : monthly ? 5 : 2} groups={[]} summary={hasReportFilters} />}>
        <TrendResults techniciansPromise={techniciansPromise} report={report} start={start}
          hasReportFilters={hasReportFilters} department={department} setDepartment={setDepartment}
          technician={technician} setTechnician={setTechnician} eventQuery={eventQuery} />
      </Suspense>
    </div>
  );
}

function TrendResults({ techniciansPromise, report, start, hasReportFilters, department, setDepartment, technician, setTechnician, eventQuery }) {
  const technicians = use(techniciansPromise);
  const departments = new Map(technicians.flatMap(({ department: dept }) => dept ? [[dept.id, dept.name]] : []));
  const matchingTechnicians = technicians.filter((tech) => department === "all" || tech.department?.id === department);
  return (
    <>
      {report === "week" && start && (
        <WeekTable key={start.toISOString()} start={start.toISOString().slice(0, 10)} technicians={technicians} />
      )}
      {report === "month" && start && (
        <MonthTable key={start.toISOString()} start={start.toISOString().slice(0, 10)} technicians={technicians} />
      )}
      {report === "comparison" && start && (
        <MonthComparisonTable key={start.toISOString()} start={start.toISOString().slice(0, 10)} technicians={technicians} />
      )}
      {hasReportFilters && (
        <>
          <FilterSelect label="Department" value={department} options={[["all", "All Dept."], ...departments]} onChange={(id) => {
            setDepartment(id);
            setTechnician("all");
          }} />
          <FilterSelect label="Technician" value={technician} onChange={setTechnician}
            options={[["all", "All Technicians"], ...matchingTechnicians.map(({ id, name }) => [id, name])]} />
        </>
      )}
      {eventQuery && (
        <TrendEventTable
          key={eventQuery}
          query={eventQuery}
          label={reportOptions.find(([value]) => value === report)[1]}
          callouts={report === "callouts"}
          technicians={matchingTechnicians}
        />
      )}
    </>
  );
}
