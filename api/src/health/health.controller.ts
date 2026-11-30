import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Pool } from 'pg';
import { Public } from '../auth/auth.decorators';
import { PG_POOL } from '../database/database.module';

const DB_TIMEOUT_MS = 2000;

/** Estado de la API y de la conexión a PostgreSQL. Público: lo usa el healthcheck de Docker. */
@Controller('health')
export class HealthController {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  @Public()
  @Get()
  async check() {
    const started = Date.now();
    let database: 'up' | 'down' = 'up';
    try {
      await Promise.race([
        this.pool.query('select 1'),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('timeout')), DB_TIMEOUT_MS),
        ),
      ]);
    } catch {
      database = 'down';
    }

    const body = {
      status: database === 'up' ? 'ok' : 'error',
      api: 'up',
      database,
      latencyMs: Date.now() - started,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    };
    if (database === 'down') {
      throw new ServiceUnavailableException({
        message: 'La base de datos no responde',
        ...body,
      });
    }
    return body;
  }
}
