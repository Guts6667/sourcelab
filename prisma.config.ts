import 'dotenv/config';

import { defineConfig } from 'prisma/config';

const fallbackDatabaseUrl =
  'postgresql://sourcelab:sourcelab@localhost:5432/sourcelab?schema=public';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env['DATABASE_URL'] ?? fallbackDatabaseUrl,
  },
});
