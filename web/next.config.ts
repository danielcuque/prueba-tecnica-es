import type { NextConfig } from "next";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

// El .env principal vive en la raíz del repo (compartido con la API y docker-compose).
// Las variables ya definidas en el entorno (ej. Docker) tienen prioridad.
const rootEnv = resolve(process.cwd(), "..", ".env");
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const nextConfig: NextConfig = {
  output: "standalone",
  // Evita que Next tome un lockfile de un directorio superior como raíz del proyecto.
  outputFileTracingRoot: process.cwd(),
  poweredByHeader: false,
};

export default nextConfig;
