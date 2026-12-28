-- Additive migration: multi-image gallery URLs for portfolio projects
ALTER TABLE "Project" ADD COLUMN IF NOT EXISTS "galleryUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
