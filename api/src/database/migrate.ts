/**
 * Aplica las migraciones SQL generadas por drizzle-kit (carpeta api/drizzle).
 * Uso: npm run db:migrate
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { join } from 'node:path';
import { Pool } from 'pg';
import { loadEnv } from '../config/load-env';

export const MIGRATIONS_FOLDER = join(__dirname, '..', '..', 'drizzle');

export async function runMigrations(connectionString: string) {
  const pool = new Pool({ connectionString });
  try {
    await migrate(drizzle(pool), { migrationsFolder: MIGRATIONS_FOLDER });
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  loadEnv();
  runMigrations(process.env.DATABASE_URL!)
    .then(() => console.log('Migraciones aplicadas.'))
    .catch((err) => {
      console.error('Error aplicando migraciones:', err);
      process.exit(1);
    });
}
