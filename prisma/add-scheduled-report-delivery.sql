CREATE TABLE IF NOT EXISTS "ScheduledReportDelivery" (
  "reportId" TEXT NOT NULL REFERENCES "ScheduledReport"("id") ON DELETE CASCADE,
  "runKey" TEXT NOT NULL,
  "recipientKey" TEXT NOT NULL,
  CONSTRAINT "ScheduledReportDelivery_pkey" PRIMARY KEY ("runKey", "recipientKey")
);

CREATE INDEX IF NOT EXISTS "ScheduledReportDelivery_reportId_idx"
  ON "ScheduledReportDelivery" ("reportId");
