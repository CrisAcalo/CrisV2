-- Additive, backwards-compatible column for per-image gallery visibility control.
ALTER TABLE "Project"
ADD COLUMN IF NOT EXISTS "hiddenGalleryUrls" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
