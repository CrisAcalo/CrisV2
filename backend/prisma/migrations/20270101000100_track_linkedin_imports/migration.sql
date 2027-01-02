CREATE TABLE "LinkedInImport" (
    "sourceKey" TEXT NOT NULL PRIMARY KEY,
    "section" TEXT NOT NULL,
    "recordId" TEXT NOT NULL
);

CREATE UNIQUE INDEX "LinkedInImport_section_recordId_key"
    ON "LinkedInImport" ("section", "recordId");
