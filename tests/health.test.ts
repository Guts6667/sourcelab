import { describe, expect, it } from 'vitest';

import { app } from '../src/api/app.js';

describe('GET /health/live', () => {
  it('confirms that the API process is alive', async () => {
    const response = await app.request('/health/live');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      service: 'sourcelab-api',
      status: 'ok',
    });
  });
});
