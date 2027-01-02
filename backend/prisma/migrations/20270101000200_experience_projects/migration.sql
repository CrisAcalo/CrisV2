CREATE TABLE "ExperienceProject" (
    "experienceId" TEXT NOT NULL REFERENCES "Experience"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "projectId" TEXT NOT NULL REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "note" VARCHAR(240),
    PRIMARY KEY ("experienceId", "projectId")
);

CREATE INDEX "ExperienceProject_projectId_idx" ON "ExperienceProject"("projectId");
