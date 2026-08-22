import type { PrismaClient } from '../generated/prisma/client.js';
import { normalizeMarkdown, sha256 } from './normalization.js';

export type Normalize = (input: string) => string;

export type ReadyResult = {
  jobId: string;
  sourceVersionId: string;
  normalizedContent: string;
  checksumSha256: string;
};

export type FinalizeReady = (result: ReadyResult) => Promise<void>;

export interface WorkerHooks {
  afterProcessing?: () => Promise<void>;
  normalize?: Normalize;
  finalizeReady?: FinalizeReady;
}

const continueImmediately = (): Promise<void> => Promise.resolve();

export function createProcessNextJob(prisma: PrismaClient) {
  const persistReady: FinalizeReady = async (result) => {
    await prisma.$transaction([
      prisma.sourceVersion.update({
        where: { id: result.sourceVersionId },
        data: {
          status: 'READY',
          normalizedContent: result.normalizedContent,
          checksumSha256: result.checksumSha256,
        },
      }),
      prisma.processingJob.update({
        where: { id: result.jobId },
        data: { status: 'READY', errorCode: null },
      }),
    ]);
  };

  async function takeNextQueuedJob() {
    const job = await prisma.processingJob.findFirst({
      where: { status: 'QUEUED' },
      include: { sourceVersion: true },
    });

    if (!job) return null;

    await prisma.$transaction([
      prisma.processingJob.update({
        where: { id: job.id },
        data: { status: 'PROCESSING', errorCode: null },
      }),
      prisma.sourceVersion.update({
        where: { id: job.sourceVersionId },
        data: { status: 'PROCESSING' },
      }),
    ]);

    return job;
  }

  return async function processNextJob({
    afterProcessing = continueImmediately,
    normalize = normalizeMarkdown,
    finalizeReady = persistReady,
  }: WorkerHooks = {}): Promise<boolean> {
    const job = await takeNextQueuedJob();
    if (!job) return false;

    await afterProcessing();

    let normalizedContent: string;
    try {
      normalizedContent = normalize(job.sourceVersion.rawContent);
    } catch (error) {
      await prisma.$transaction([
        prisma.sourceVersion.update({
          where: { id: job.sourceVersionId },
          data: { status: 'FAILED' },
        }),
        prisma.processingJob.update({
          where: { id: job.id },
          data: { status: 'FAILED', errorCode: 'NORMALIZATION_FAILED' },
        }),
      ]);
      throw error;
    }

    await finalizeReady({
      jobId: job.id,
      sourceVersionId: job.sourceVersionId,
      normalizedContent,
      checksumSha256: sha256(normalizedContent),
    });

    return true;
  };
}
