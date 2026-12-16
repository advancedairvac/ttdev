BEGIN;
ALTER TABLE "User" ALTER COLUMN "email" DROP NOT NULL;

DELETE FROM "AccountRecoveryRequest" AS request USING "User" AS account
WHERE request."userId" = account."id" AND account."role" = 'TECHNICIAN';

DELETE FROM "ScheduledReportRecipient" AS recipient USING "User" AS account
WHERE recipient."userId" = account."id" AND account."role" = 'TECHNICIAN';

UPDATE "User"
SET "email" = NULL, "username" = NULL, "passwordHash" = NULL,
    "sessionVersion" = "sessionVersion" + 1, "updatedAt" = CURRENT_TIMESTAMP,
    "status" = CASE WHEN "status" = 'INVITED' THEN 'ACTIVE'::"UserStatus" ELSE "status" END
WHERE "role" = 'TECHNICIAN'
  AND ("email" IS NOT NULL OR "username" IS NOT NULL OR "passwordHash" IS NOT NULL OR "status" = 'INVITED');
COMMIT;
