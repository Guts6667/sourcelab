import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { afterAll, describe, expect, it } from 'vitest';

import { createPrismaClient } from '../../src/database/client.js';
import { createQueueImport } from '../../src/services/queue-import.js';
import { createProcessNextJob } from '../../src/worker/process-next-job.js';

const execFileAsync = promisify(execFile);
const apiUrl = process.env['SOURCELAB_URL'] ?? 'http://localhost:3000';
const databaseUrl =
  process.env['DATABASE_URL'] ??
  'postgresql://sourcelab:local-only@localhost:5433/sourcelab';
const prisma = createPrismaClient(databaseUrl);

type ProjectResponse = { data: { id: string; title: string } };
type QueuedResponse = {
  data: {
    sourceId: string;
    sourceVersionId: string;
    jobId: string;
    status: 'QUEUED';
  };
};
type JobResponse = {
  data: {
    id: string;
    sourceVersionId: string;
    status: string;
    errorCode: string | null;
  };
};
type VersionsResponse = {
  data: Array<{
    id: string;
    status: string;
    rawContent: string;
    normalizedContent: string | null;
    checksumSha256: string | null;
  }>;
};

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }
  return (await response.json()) as T;
}

async function createProject(title: string) {
  const response = await fetch(`${apiUrl}/projects`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  return (await readJson<ProjectResponse>(response)).data;
}

async function importMarkdown(
  projectId: string,
  origin: string,
  content: string,
) {
  const response = await fetch(`${apiUrl}/projects/${projectId}/imports`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      title: 'Architecture du corpus',
      origin,
      versionLabel: 'v1',
      markdownText: content,
    }),
  });
  return (await readJson<QueuedResponse>(response)).data;
}

async function getJob(jobId: string) {
  return (
    await readJson<JobResponse>(await fetch(`${apiUrl}/imports/${jobId}`))
  ).data;
}

async function getVersions(sourceId: string) {
  return (
    await readJson<VersionsResponse>(
      await fetch(`${apiUrl}/sources/${sourceId}/versions`),
    )
  ).data;
}

async function runOneWorkerIteration(): Promise<void> {
  await execFileAsync('docker', ['compose', 'run', '--rm', 'worker']);
}

describe('SourceLab vertical integration', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('proves atomic queueing, READY output and a controlled FAILED state', async () => {
    const project = await createProject(`Corpus integration ${Date.now()}`);
    const queued = await importMarkdown(
      project.id,
      `internal://ready-${Date.now()}.md`,
      '# Preuve',
    );

    expect(queued.status).toBe('QUEUED');
    await runOneWorkerIteration();

    const readyJob = await getJob(queued.jobId);
    const versions = await getVersions(queued.sourceId);
    const readyVersion = versions.find(
      (candidate) => candidate.id === queued.sourceVersionId,
    );

    expect(readyJob).toMatchObject({
      sourceVersionId: queued.sourceVersionId,
      status: 'READY',
      errorCode: null,
    });
    expect(readyVersion).toMatchObject({
      status: 'READY',
      normalizedContent: '# Preuve\n',
      checksumSha256:
        '943cceaa88e443aaf84bcd7ba8e474d23d4f3658b71c25b32a10c7fbba1a3eea',
    });

    const beforeRollback = await Promise.all([
      prisma.source.count(),
      prisma.sourceVersion.count(),
      prisma.processingJob.count(),
    ]);
    const queueWithFailingJob = createQueueImport(prisma, () =>
      Promise.reject(new Error('forced job creation failure')),
    );

    await expect(
      queueWithFailingJob(project.id, {
        title: 'Rollback proof',
        origin: `internal://rollback-${Date.now()}.md`,
        versionLabel: 'v1',
        markdownText: '# Rollback',
      }),
    ).rejects.toThrow('forced job creation failure');
    await expect(
      Promise.all([
        prisma.source.count(),
        prisma.sourceVersion.count(),
        prisma.processingJob.count(),
      ]),
    ).resolves.toEqual(beforeRollback);

    const failed = await importMarkdown(
      project.id,
      `internal://failed-${Date.now()}.md`,
      '# Échec contrôlé',
    );
    const processNextJob = createProcessNextJob(prisma);
    await expect(
      processNextJob({
        normalize: () => {
          throw new Error('forced normalization failure');
        },
      }),
    ).rejects.toThrow('forced normalization failure');

    const failedJob = await getJob(failed.jobId);
    const failedVersions = await getVersions(failed.sourceId);
    const failedVersion = failedVersions.find(
      (candidate) => candidate.id === failed.sourceVersionId,
    );
    expect(failedJob).toMatchObject({
      status: 'FAILED',
      errorCode: 'NORMALIZATION_FAILED',
    });
    expect(failedVersion).toMatchObject({
      status: 'FAILED',
      rawContent: '# Échec contrôlé',
      normalizedContent: null,
      checksumSha256: null,
    });
  });
});
