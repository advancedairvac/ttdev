BEGIN;

CREATE TABLE "Department" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "nameKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

CREATE UNIQUE INDEX "Department_nameKey_key" ON "Department"("nameKey");

ALTER TABLE "User" ADD COLUMN "departmentId" TEXT;
CREATE INDEX "User_departmentId_idx" ON "User"("departmentId");
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey"
  FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "Department" ("id", "name", "nameKey", "updatedAt") VALUES
  ('service', 'Service', 'service', CURRENT_TIMESTAMP),
  ('automotive', 'Automotive', 'automotive', CURRENT_TIMESTAMP),
  ('hvac-r', 'HVAC+R', 'hvac+r', CURRENT_TIMESTAMP);

WITH assignments ("username", "departmentId") AS (
  VALUES
    ('jackv', 'service'), ('mikem', 'service'), ('joen', 'service'),
    ('robertol', 'service'), ('robk', 'service'), ('joer', 'service'),
    ('trevorm', 'service'), ('tannerc', 'service'), ('fabianl', 'service'), ('julioa', 'service'),
    ('robertoljr', 'automotive'), ('alanr', 'automotive'), ('deomarc', 'automotive'),
    ('miked', 'hvac-r')
)
UPDATE "User" AS u
SET "departmentId" = a."departmentId", "updatedAt" = CURRENT_TIMESTAMP
FROM assignments AS a
WHERE u."username" = a."username" AND u."role" = 'TECHNICIAN' AND u."departmentId" IS NULL;

COMMIT;
