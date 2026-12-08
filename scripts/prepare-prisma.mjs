import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const dbUrl = process.env.DATABASE_URL || '';
const isPostgres = dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');

const schemaPath = path.join(process.cwd(), 'prisma', 'schema.prisma');
const pgSchemaPath = path.join(process.cwd(), 'prisma', 'schema.postgres.prisma');

if (isPostgres && fs.existsSync(pgSchemaPath)) {
  console.log('[prepare-prisma] Detected PostgreSQL DATABASE_URL. Switching schema to postgresql...');
  fs.copyFileSync(pgSchemaPath, schemaPath);

  console.log('[prepare-prisma] Generating PostgreSQL Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });

  if (process.env.VERCEL || process.env.RUN_DB_SYNC === 'true') {
    console.log('[prepare-prisma] Pushing schema and seeding PostgreSQL database...');
    execSync('npx prisma db push --skip-generate', { stdio: 'inherit' });
    execSync('npx tsx prisma/seed.ts', { stdio: 'inherit' });
  }
} else {
  console.log('[prepare-prisma] Using local SQLite schema.');
}
