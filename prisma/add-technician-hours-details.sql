BEGIN;

CREATE TYPE "TechnicianWorkStatus" AS ENUM ('NO_DATA_RECEIVED', 'WORKED', 'CALLED_OUT');

ALTER TABLE "TechnicianDailyHours"
  ALTER COLUMN "hoursProduced" DROP NOT NULL,
  ADD COLUMN "hoursWorked" DECIMAL(6,2),
  ADD COLUMN "emergencyHours" DECIMAL(6,2),
  ADD COLUMN "warrantyHours" DECIMAL(6,2),
  ADD COLUMN "overtimeHours" DECIMAL(6,2),
  ADD COLUMN "workStatus" "TechnicianWorkStatus" NOT NULL DEFAULT 'NO_DATA_RECEIVED',
  ADD COLUMN "notes" TEXT;

COMMIT;
