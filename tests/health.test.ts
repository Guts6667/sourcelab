import { afterEach, describe, expect, it, vi } from 'vitest';

import { app, createApp } from '../src/api/app.js';
import { InMemoryProjectRepository } from '../src/repositories/project.js';

describe('GET /health/live', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['ready', () => Promise.resolve(), 200, 'ready'],
    [
      'not ready',
      () => Promise.reject(new Error('database unavailable')),
      503,
      'not_ready',
    ],
  ])(
    'reports database readiness as %s',
    async (_name, probe, status, bodyStatus) => {
      vi.spyOn(console, 'info').mockImplementation(() => undefined);
      const testApp = createApp(new InMemoryProjectRepository(), probe);

      const response = await testApp.request('/health/ready');

      expect(response.status).toBe(status);
      await expect(response.json()).resolves.toEqual({ status: bodyStatus });
    },
  );

  it('confirms that the API process is alive', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const response = await app.request('/health/live');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      service: 'sourcelab-api',
      status: 'ok',
    });

    const requestId = response.headers.get('x-request-id');
    expect(requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );

    const log = JSON.parse(String(info.mock.calls.at(-1)?.[0])) as {
      requestId: string;
      method: string;
      path: string;
      status: number;
    };
    expect(log).toEqual({
      requestId,
      method: 'GET',
      path: '/health/live',
      status: 200,
    });
  });

  it.each([
    ['GET', '/absente'],
    ['POST', '/health/live'],
  ])('correlates a 404 for %s %s', async (method, path) => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);

    const response = await app.request(path, { method });

    expect(response.status).toBe(404);
    const requestId = response.headers.get('x-request-id');
    const log = JSON.parse(String(info.mock.calls.at(-1)?.[0])) as {
      requestId: string;
      method: string;
      path: string;
      status: number;
    };
    expect(log).toEqual({ requestId, method, path, status: 404 });
  });
});
