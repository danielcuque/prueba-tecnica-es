import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Archivos .env que se buscan, en orden de prioridad.
 * El .env principal vive en la raíz del repo (un nivel arriba de api/).
 */
export const ENV_FILE_PATHS = [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '..', '.env'),
];

/**
 * Carga variables desde .env para scripts que corren fuera de Nest (migraciones, CLI).
 * process.loadEnvFile no sobrescribe variables ya definidas, así que las del
 * entorno (ej. Docker) tienen prioridad.
 */
export function loadEnv() {
  for (const path of ENV_FILE_PATHS) {
    if (existsSync(path)) process.loadEnvFile(path);
  }
}
