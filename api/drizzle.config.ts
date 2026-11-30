import { defineConfig } from 'drizzle-kit';
import { loadEnv } from './src/config/load-env';

loadEnv();

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL! },
});
