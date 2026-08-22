import { randomUUID } from 'node:crypto';

import { Hono } from 'hono';

import { CreateProjectInputSchema } from '../contracts/project.js';
import { ImportSourceInputSchema } from '../contracts/import-source.js';
import {
  InMemoryProjectRepository,
  type ProjectRepository,
} from '../repositories/project.js';
import {
  ProjectNotFoundError,
  type QueueSource,
} from '../services/queue-import.js';
import type { ImportQueries } from '../services/import-queries.js';

export type AppEnvironment = {
  Variables: {
    requestId: string;
  };
};

export type ReadinessProbe = () => Promise<void>;

const readyByDefault: ReadinessProbe = () => Promise.resolve();
const queueUnavailable: QueueSource = () =>
  Promise.reject(new Error('Import queue is not configured'));
const emptyImportQueries: ImportQueries = {
  findJob: () => Promise.resolve(null),
  findSourceVersions: () => Promise.resolve([]),
};

export function createApp(
  projectRepository: ProjectRepository,
  readinessProbe: ReadinessProbe = readyByDefault,
  queueSource: QueueSource = queueUnavailable,
  importQueries: ImportQueries = emptyImportQueries,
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

  app.post('/projects/:projectId/imports', async (context) => {
    let body: unknown;

    try {
      body = await context.req.json();
    } catch {
      return context.json({ error: { code: 'INVALID_JSON' } }, 400);
    }

    const parsed = ImportSourceInputSchema.safeParse(body);
    if (!parsed.success) {
      return context.json({ error: { code: 'VALIDATION_ERROR' } }, 400);
    }

    const queued = await queueSource(
      context.req.param('projectId'),
      parsed.data,
    );
    return context.json({ data: queued }, 201);
  });

  app.get('/imports/:jobId', async (context) => {
    const job = await importQueries.findJob(context.req.param('jobId'));

    return job
      ? context.json({ data: job }, 200)
      : context.json({ error: { code: 'JOB_NOT_FOUND' } }, 404);
  });

  app.get('/sources/:sourceId/versions', async (context) => {
    const versions = await importQueries.findSourceVersions(
      context.req.param('sourceId'),
    );
    return context.json({ data: versions }, 200);
  });

  app.onError((error, context) => {
    if (error instanceof ProjectNotFoundError) {
      return context.json({ error: { code: error.code } }, 404);
    }

    console.error(
      JSON.stringify({
        event: 'request_failed',
        requestId: context.get('requestId'),
        error: error.message,
      }),
    );
    return context.json({ error: { code: 'INTERNAL_ERROR' } }, 500);
  });

  return app;
}

export const app = createApp(new InMemoryProjectRepository());
