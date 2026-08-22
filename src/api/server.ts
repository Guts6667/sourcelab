import { serve } from '@hono/node-server';

import { createApp } from './app.js';
import { loadConfig } from '../config.js';
import { createPrismaClient } from '../database/client.js';
import { PrismaProjectRepository } from '../repositories/prisma-project.js';
import { createImportQueries } from '../services/import-queries.js';
import { createQueueImport } from '../services/queue-import.js';

const config = loadConfig();
const prisma = createPrismaClient(config.DATABASE_URL);
const projectRepository = new PrismaProjectRepository(prisma);
const app = createApp(
  projectRepository,
  async () => {
    await prisma.$queryRaw`SELECT 1`;
  },
  createQueueImport(prisma),
  createImportQueries(prisma),
);

const server = serve({
  fetch: app.fetch,
  port: config.PORT,
});

console.info(`SourceLab API listening on http://localhost:${config.PORT}`);

function stopServer(signal: NodeJS.Signals): void {
  console.info(`Received ${signal}; stopping SourceLab API.`);
  server.close((error) => {
    if (error) {
      console.error('SourceLab API could not stop cleanly.', error);
      process.exitCode = 1;
      return;
    }

    void prisma.$disconnect().finally(() => {
      process.exitCode = 0;
    });
  });
}

process.once('SIGINT', stopServer);
process.once('SIGTERM', stopServer);
