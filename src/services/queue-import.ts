import type { Prisma, PrismaClient } from "../generated/prisma/client.js";
import type { ImportSourceInput } from "../contracts/import-source.js";

export class ProjectNotFoundError extends Error {
  readonly code = "PROJECT_NOT_FOUND";

  constructor(projectId: string) {
    super(`Project ${projectId} was not found`);
    this.name = "ProjectNotFoundError";
  }
}

export type QueuedImport = {
  sourceId: string;
  sourceVersionId: string;
  jobId: string;
  status: "QUEUED";
};

export type CreateJob = (
  transaction: Prisma.TransactionClient,
  sourceVersionId: string,
) => Promise<{ id: string }>;

export type QueueSource = (
  projectId: string,
  input: ImportSourceInput,
) => Promise<QueuedImport>;

const createProcessingJob: CreateJob = (transaction, sourceVersionId) =>
  transaction.processingJob.create({
    data: { sourceVersionId, status: "QUEUED" },
  });

export function createQueueImport(
  prisma: PrismaClient,
  createJob: CreateJob = createProcessingJob,
): QueueSource {
  return (projectId, input) =>
    prisma.$transaction(async (transaction) => {
      const project = await transaction.project.findUnique({
        where: { id: projectId },
      });
      if (!project) {
        throw new ProjectNotFoundError(projectId);
      }

      const source = await transaction.source.upsert({
        where: {
          projectId_origin: { projectId, origin: input.origin },
        },
        update: { title: input.title },
        create: {
          projectId,
          title: input.title,
          origin: input.origin,
        },
      });

      const sourceVersion = await transaction.sourceVersion.create({
        data: {
          sourceId: source.id,
          versionLabel: input.versionLabel,
          mediaType: "text/markdown",
          rawContent: input.markdownText,
          status: "QUEUED",
        },
      });

      const job = await createJob(transaction, sourceVersion.id);

      return {
        sourceId: source.id,
        sourceVersionId: sourceVersion.id,
        jobId: job.id,
        status: "QUEUED",
      };
    });
}
