CREATE TABLE "Source" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "origin" TEXT NOT NULL,

    CONSTRAINT "Source_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SourceVersion" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "versionLabel" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL,
    "rawContent" TEXT NOT NULL,
    "normalizedContent" TEXT,
    "checksumSha256" TEXT,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',

    CONSTRAINT "SourceVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProcessingJob" (
    "id" TEXT NOT NULL,
    "sourceVersionId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "errorCode" TEXT,

    CONSTRAINT "ProcessingJob_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Source_projectId_origin_key" ON "Source"("projectId", "origin");

ALTER TABLE "Source" ADD CONSTRAINT "Source_projectId_fkey"
  FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "SourceVersion" ADD CONSTRAINT "SourceVersion_sourceId_fkey"
  FOREIGN KEY ("sourceId") REFERENCES "Source"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ProcessingJob" ADD CONSTRAINT "ProcessingJob_sourceVersionId_fkey"
  FOREIGN KEY ("sourceVersionId") REFERENCES "SourceVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
