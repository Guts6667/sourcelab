import { randomUUID } from 'node:crypto';

import { Hono } from 'hono';

import { CreateProjectInputSchema } from '../contracts/project.js';
import {
  InMemoryProjectRepository,
  type ProjectRepository,
} from '../repositories/project.js';

export type AppEnvironment = {
  Variables: {
    requestId: string;
  };
};

export type ReadinessProbe = () => Promise<void>;

const readyByDefault: ReadinessProbe = () => Promise.resolve();

export function createApp(
  projectRepository: ProjectRepository,
  readinessProbe: ReadinessProbe = readyByDefault,
) {
  const app = new Hono<AppEnvironment>();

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

  app.get('/health/ready', async (context) => {
    try {
      await readinessProbe();
      return context.json({ status: 'ready' }, 200);
    } catch {
      return context.json({ status: 'not_ready' }, 503);
    }
  });

  app.post('/projects', async (context) => {
    let body: unknown;

    try {
      body = await context.req.json();
    } catch {
      return context.json(
        {
          error: {
            code: 'INVALID_JSON',
            message: 'Le corps doit être un JSON valide.',
          },
        },
        400,
      );
    }

    const parsed = CreateProjectInputSchema.safeParse(body);

    if (!parsed.success) {
      return context.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Le projet ne respecte pas le contrat.',
            issues: parsed.error.issues.map((issue) => ({
              path: issue.path.join('.'),
              message: issue.message,
            })),
          },
        },
        400,
      );
    }

    const project = await projectRepository.create(parsed.data);
    return context.json({ data: project }, 201);
  });

  return app;
}

export const app = createApp(new InMemoryProjectRepository());
