import type { PrismaClient } from '../generated/prisma/client.js';

export type ImportJobView = {
  id: string;
  sourceVersionId: string;
  status: string;
  errorCode: string | null;
};

export type SourceVersionView = {
  id: string;
  status: string;
  rawContent: string;
  normalizedContent: string | null;
  checksumSha256: string | null;
};

export interface ImportQueries {
  findJob(jobId: string): Promise<ImportJobView | null>;
  findSourceVersions(sourceId: string): Promise<SourceVersionView[]>;
}

export function createImportQueries(prisma: PrismaClient): ImportQueries {
  return {
    findJob: (jobId) =>
      prisma.processingJob.findUnique({
        where: { id: jobId },
        select: {
          id: true,
          sourceVersionId: true,
          status: true,
          errorCode: true,
        },
      }),
    findSourceVersions: (sourceId) =>
      prisma.sourceVersion.findMany({
        where: { sourceId },
        select: {
          id: true,
          status: true,
          rawContent: true,
          normalizedContent: true,
          checksumSha256: true,
        },
      }),
  };
}
