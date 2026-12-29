-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'FEATURED', 'PRIMARY');

-- AlterTable
ALTER TABLE "Project" ADD COLUMN "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT';

-- Backfill existing projects preserving current production selection:
-- Primary stays PRIMARY, all currently published projects become FEATURED (shown on home), drafts stay DRAFT.
UPDATE "Project"
SET "status" = CASE
    WHEN "isPublished" = true AND "isFeatured" = true THEN 'PRIMARY'::"ProjectStatus"
    WHEN "isPublished" = true THEN 'FEATURED'::"ProjectStatus"
    ELSE 'DRAFT'::"ProjectStatus"
END;
