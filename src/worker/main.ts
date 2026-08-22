import { loadConfig } from '../config.js';
import { createPrismaClient } from '../database/client.js';
import { createProcessNextJob } from './process-next-job.js';

const config = loadConfig();
const prisma = createPrismaClient(config.DATABASE_URL);
const processNextJob = createProcessNextJob(prisma);

try {
  const processed = await processNextJob();
  console.info(JSON.stringify({ event: 'worker_iteration', processed }));
} catch (error) {
  console.error(
    JSON.stringify({
      event: 'worker_failed',
      error: error instanceof Error ? error.message : 'unknown',
    }),
  );
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
