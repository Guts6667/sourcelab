import { afterEach, describe, expect, it, vi } from 'vitest';

import { createApp } from '../src/api/app.js';
import type { QueueSource } from '../src/services/queue-import.js';
import { ProjectNotFoundError } from '../src/services/queue-import.js';
import { InMemoryProjectRepository } from '../src/repositories/project.js';

const validInput = {
  title: 'Architecture du corpus',
  origin: 'internal://architecture.md',
  versionLabel: 'v1',
  markdownText: '# Architecture\n',
};

function createTestApp(queueSource: QueueSource) {
  return createApp(
    new InMemoryProjectRepository(),
    () => Promise.resolve(),
    queueSource,
  );
}

describe('POST /projects/:projectId/imports', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the three linked identifiers for a queued import', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const queueSource: QueueSource = vi.fn().mockResolvedValue({
      sourceId: 'source-1',
      sourceVersionId: 'version-1',
      jobId: 'job-1',
      status: 'QUEUED',
    });

    const response = await createTestApp(queueSource).request(
      '/projects/project-1/imports',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(validInput),
      },
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      data: {
        sourceId: 'source-1',
        sourceVersionId: 'version-1',
        jobId: 'job-1',
        status: 'QUEUED',
      },
    });
    expect(queueSource).toHaveBeenCalledWith('project-1', validInput);
  });

  it('rejects an invalid payload before queueing', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const queueSource: QueueSource = vi.fn();

    const response = await createTestApp(queueSource).request(
      '/projects/project-1/imports',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...validInput, markdownText: '' }),
      },
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(queueSource).not.toHaveBeenCalled();
  });

  it('maps a missing project to a correlated 404', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const queueSource: QueueSource = () =>
      Promise.reject(new ProjectNotFoundError('missing'));

    const response = await createTestApp(queueSource).request(
      '/projects/missing/imports',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(validInput),
      },
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: { code: 'PROJECT_NOT_FOUND' },
    });
    expect(response.headers.get('x-request-id')).toBeTruthy();
  });

  it('hides an unexpected error and correlates its log', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const errorLog = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const queueSource: QueueSource = () =>
      Promise.reject(new Error('database details must stay private'));

    const response = await createTestApp(queueSource).request(
      '/projects/project-1/imports',
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(validInput),
      },
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: { code: 'INTERNAL_ERROR' },
    });
    const requestId = response.headers.get('x-request-id');
    expect(requestId).toBeTruthy();
    const loggedError = JSON.parse(String(errorLog.mock.calls[0]?.[0])) as {
      requestId: string;
    };
    expect(loggedError.requestId).toBe(requestId);
    expect(info).toHaveBeenCalled();
  });
});
