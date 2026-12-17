"use client";

import { useRef, useState } from "react";

import Breadcrumbs from "@/components/ui/breadcrumbs";
import DateNavigation, { useToday } from "@/components/ui/date-navigation";
import Input from "@/components/ui/input";
import DailyReport from "@/components/settings/daily-report";
import ShareReportForm from "@/components/settings/share-report-form";
import WeekTable from "@/components/trend/week-table";
import MonthTable from "@/components/trend/month-table";
import SvgIcon from "@/components/icons/svg-icons";
import { datePeriodStart } from "@/lib/date/date-key";
import { reportFrequencies } from "@/lib/scheduled-reports";

const weekLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export default function ReportReviewFilter({ technicians }) {
  const [frequency, setFrequency] = useState(reportFrequencies[0]);
  const [selections, setSelections] = useState({});
  const previewRef = useRef(null);
  const today = useToday();
  const unit = frequency === "Daily" ? "day" : frequency === "Weekly" ? "week" : "month";
  const selected = selections[unit];
  const date = datePeriodStart(selected && selected <= today ? selected : today, unit);
  const title = `${frequency} Report`;
  const start = date ? new Date(date + "T00:00:00Z") : null;
  const period = !start ? "" : unit === "week"
    ? weekLabel.formatRange(start, new Date(start.getTime() + 6 * 86_400_000))
    : monthLabel.format(start);

  return (
    <>
      <Breadcrumbs items={[{ label: "Tech Tracker", href: "/dashboard" }]} currentPage="Review Report" />
      <h1 className="sr-only">{title}</h1>
      <div className="w-full min-w-0 [--page-content-width:60rem] viewport-centered">
        <div className="flex w-full max-w-[42rem] flex-col gap-3">
          <DateNavigation key={unit} unit={unit} value={date}
            onChange={(value) => setSelections((current) => ({ ...current, [unit]: value }))} />
          <Input
            as="select"
            variant="plain"
            name="reportFrequency"
            aria-label="Report type"
            className="cursor-pointer uppercase"
            hideEmptyOption
            value={frequency}
            onChange={(event) => setFrequency(event.target.value)}
          >
            {reportFrequencies.map((value) => <option key={value} value={value}>{value} Report</option>)}
          </Input>
        </div>
        <section ref={previewRef} aria-label={title} className="mt-6 flex w-full min-w-0 max-w-[60rem] flex-col gap-4">
          <div className="border-b border-neutral-200 pb-3">
            <SvgIcon name="logo" className="inline-flex w-28 text-black [&>svg]:h-auto [&>svg]:w-full" />
          </div>
          {frequency === "Daily" ? (
            date && <DailyReport key={date} date={date} technicians={technicians} />
          ) : (
            <>
              <p className="text-xs font-medium"><strong>Tech Tracker</strong> / {title}</p>
              <p className="flex min-h-11 items-center gap-2 text-sm font-semibold uppercase">
                <SvgIcon name="calendar" className="inline-flex size-5 shrink-0 [&>svg]:size-full" />
                {period}
              </p>
              {frequency === "Weekly" && date && (
                <WeekTable key={date} start={date} technicians={technicians} />
              )}
              {frequency === "Monthly" && date && (
                <MonthTable key={date} start={date} technicians={technicians} />
              )}
            </>
          )}
          <footer className="mt-12 flex flex-col gap-8 border-t border-neutral-300 pt-4 pb-8 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <p className="text-lg font-semibold sm:text-xl">Men produce, boys consume.</p>
            <p className="text-xs text-neutral-600">Tech Tracker v2 © 2026 Advanced Air &amp; Vacuum</p>
          </footer>
        </section>
        <ShareReportForm key={`${title}-${date}`} previewRef={previewRef} title={title} date={date} period={unit === "day" ? date : period} />
      </div>
    </>
  );
}
