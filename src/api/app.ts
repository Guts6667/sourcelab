import { Hono } from 'hono';

export const app = new Hono();

app.get('/health/live', (context) =>
  context.json({
    service: 'sourcelab-api',
    status: 'ok',
  }),
);
