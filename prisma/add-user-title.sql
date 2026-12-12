BEGIN;

ALTER TABLE "User" ADD COLUMN "title" TEXT;

UPDATE "User"
SET "title" = CASE "username"
  WHEN 'jackv' THEN 'CSO / Tech'
  WHEN 'mikem' THEN 'Master Tech'
END
WHERE "role" = 'TECHNICIAN' AND "username" IN ('jackv', 'mikem');

COMMIT;
