import { afterEach, describe, expect, it, vi } from 'vitest';

import { createApp } from '../src/api/app.js';
import { InMemoryProjectRepository } from '../src/repositories/project.js';

function createTestContext() {
  const repository = new InMemoryProjectRepository();
  return { app: createApp(repository), repository };
}

describe('POST /projects', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a project from a normalized title', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const { app, repository } = createTestContext();

    const response = await app.request('/projects', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: ' Corpus SourceLab ' }),
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      data: { title: 'Corpus SourceLab' },
    });
    expect(repository.count()).toBe(1);
    expect(response.headers.get('x-request-id')).toBeTruthy();
  });

  it.each([
    ['empty title', JSON.stringify({ title: '   ' }), 'VALIDATION_ERROR'],
    ['invalid JSON', '{', 'INVALID_JSON'],
  ])('rejects %s before storage', async (_name, body, expectedCode) => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const { app, repository } = createTestContext();

    const response = await app.request('/projects', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: expectedCode },
    });
    expect(repository.count()).toBe(0);
    expect(response.headers.get('x-request-id')).toBeTruthy();
  });
});
