BEGIN;

CREATE TABLE "TechnicianDailyHours" (
  "technicianId" TEXT NOT NULL,
  "date" DATE NOT NULL,
  "hoursProduced" DECIMAL(6,2) NOT NULL,
  CONSTRAINT "TechnicianDailyHours_pkey" PRIMARY KEY ("technicianId", "date"),
  CONSTRAINT "TechnicianDailyHours_technicianId_fkey"
    FOREIGN KEY ("technicianId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "TechnicianDailyHours_date_idx" ON "TechnicianDailyHours"("date");

COMMIT;
