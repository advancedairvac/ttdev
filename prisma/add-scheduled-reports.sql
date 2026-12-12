BEGIN;

CREATE TYPE "ReportFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY');
CREATE TYPE "ReportWeekday" AS ENUM ('MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN');

CREATE TABLE "ScheduledReport" (
  "id" TEXT PRIMARY KEY,
  "name" VARCHAR(100) NOT NULL,
  "subject" VARCHAR(200) NOT NULL,
  "schedules" "ReportFrequency"[] NOT NULL CHECK (cardinality("schedules") > 0),
  "days" "ReportWeekday"[] NOT NULL DEFAULT ARRAY[]::"ReportWeekday"[],
  "reportingTime" VARCHAR(5) NOT NULL CHECK ("reportingTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  "timezone" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE TABLE "ScheduledReportRecipient" (
  "reportId" TEXT NOT NULL REFERENCES "ScheduledReport"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY ("reportId", "userId")
);

CREATE INDEX "ScheduledReportRecipient_userId_idx" ON "ScheduledReportRecipient"("userId");

CREATE TABLE "ScheduledReportCustomRecipient" (
  "reportId" TEXT NOT NULL REFERENCES "ScheduledReport"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "email" VARCHAR(254) NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  PRIMARY KEY ("reportId", "email")
);

COMMIT;
