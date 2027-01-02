BEGIN;
ALTER TABLE "Experience" ADD CONSTRAINT "Experience_valid_period" CHECK ("endDate" IS NULL OR "endDate" >= "startDate");
ALTER TABLE "Education" ADD CONSTRAINT "Education_valid_period" CHECK ("endDate" IS NULL OR "endDate" >= "startDate");
COMMIT;
