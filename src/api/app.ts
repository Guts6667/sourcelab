import { randomUUID } from 'node:crypto';

import { Hono } from 'hono';

export type AppEnvironment = {
  Variables: {
    requestId: string;
  };
};

export const app = new Hono<AppEnvironment>();

app.use('*', async (context, next) => {
  const requestId = randomUUID();
  context.set('requestId', requestId);

  await next();

  context.header('X-Request-Id', requestId);
  console.info(
    JSON.stringify({
      requestId,
      method: context.req.method,
      path: context.req.path,
      status: context.res.status,
    }),
  );
});

app.get('/health/live', (context) =>
  context.json({
    service: 'sourcelab-api',
    status: 'ok',
  }),
);
