import { ConfigModule } from '@nestjs/config';
import { ENV_FILE_PATHS } from './load-env';

const REQUIRED = ['DATABASE_URL', 'JWT_SECRET'] as const;

/** Falla rápido al arrancar si falta configuración crítica. */
export function validateEnv(env: Record<string, unknown>) {
  const missing = REQUIRED.filter((k) => !env[k]);
  if (missing.length) {
    throw new Error(`Faltan variables de entorno: ${missing.join(', ')}`);
  }
  if (String(env.JWT_SECRET).length < 32) {
    throw new Error('JWT_SECRET debe tener al menos 32 caracteres');
  }
  return env;
}

export const AppConfigModule = ConfigModule.forRoot({
  isGlobal: true,
  envFilePath: ENV_FILE_PATHS,
  validate: validateEnv,
});
