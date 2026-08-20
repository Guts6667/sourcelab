import { serve } from '@hono/node-server';

import { app } from './app.js';
import { loadConfig } from '../config.js';

const config = loadConfig();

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

    process.exitCode = 0;
  });
}

process.once('SIGINT', stopServer);
process.once('SIGTERM', stopServer);
