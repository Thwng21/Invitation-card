import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma CLI config (migrate, studio, seed).
 * The CLI uses DIRECT_URL: migrations need a session connection, which
 * Supabase's transaction pooler (DATABASE_URL, port 6543) does not provide.
 * The running app connects with DATABASE_URL through @prisma/adapter-pg.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env['DIRECT_URL'] ?? process.env['DATABASE_URL'],
  },
});
