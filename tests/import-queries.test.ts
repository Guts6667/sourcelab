import { afterEach, describe, expect, it, vi } from 'vitest';

import { createApp } from '../src/api/app.js';
import type { ImportQueries } from '../src/services/import-queries.js';
import { InMemoryProjectRepository } from '../src/repositories/project.js';

function createTrackingApp(importQueries: ImportQueries) {
  return createApp(
    new InMemoryProjectRepository(),
    () => Promise.resolve(),
    undefined,
    importQueries,
  );
}

describe('import tracking routes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns a job without changing its state', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const findJob = vi.fn().mockResolvedValue({
      id: 'job-1',
      sourceVersionId: 'version-1',
      status: 'PROCESSING',
      errorCode: null,
    });
    const app = createTrackingApp({
      findJob,
      findSourceVersions: () => Promise.resolve([]),
    });

    const response = await app.request('/imports/job-1');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: { id: 'job-1', status: 'PROCESSING' },
    });
    expect(findJob).toHaveBeenCalledOnce();
  });

  it('returns JOB_NOT_FOUND for an unknown job', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const app = createTrackingApp({
      findJob: () => Promise.resolve(null),
      findSourceVersions: () => Promise.resolve([]),
    });

    const response = await app.request('/imports/missing');

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: { code: 'JOB_NOT_FOUND' },
    });
  });

  it('lists versions for one source', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const app = createTrackingApp({
      findJob: () => Promise.resolve(null),
      findSourceVersions: () =>
        Promise.resolve([
          {
            id: 'version-1',
            status: 'READY',
            rawContent: '# Source\r\n',
            normalizedContent: '# Source\n',
            checksumSha256:
              'bc0f7a2bc3aaaa2629e0a72f483f8ca62fcee7f5933dc776dd567a68a8b258e9',
          },
        ]),
    });

    const response = await app.request('/sources/source-1/versions');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: [{ id: 'version-1', status: 'READY' }],
    });
  });
});
