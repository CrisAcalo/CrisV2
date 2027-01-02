CREATE TABLE "PortfolioProjectImport" (
    "slug" TEXT NOT NULL,
    "projectId" TEXT,
    CONSTRAINT "PortfolioProjectImport_pkey" PRIMARY KEY ("slug")
);

CREATE UNIQUE INDEX "PortfolioProjectImport_projectId_key" ON "PortfolioProjectImport"("projectId");
ALTER TABLE "PortfolioProjectImport" ADD CONSTRAINT "PortfolioProjectImport_projectId_fkey"
    FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;
