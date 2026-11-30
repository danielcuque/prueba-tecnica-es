/**
 * Carga inicial desde el CSV.
 * Uso: npm run load            (usa CSV_PATH o ../data/productos.csv)
 *      npm run load -- <ruta>  (otro archivo)
 *
 * Se implementa como comando y no como endpoint POST /load para no exponer
 * una operación de escritura sin autenticación.
 */
import { Logger, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { resolve } from 'node:path';
import { AppConfigModule } from '../config/config';
import { loadEnv } from '../config/load-env';
import { DatabaseModule } from '../database/database.module';
import { runMigrations } from '../database/migrate';
import { ImportModule } from './import.module';
import { ImportService } from './import.service';

@Module({ imports: [AppConfigModule, DatabaseModule, ImportModule] })
class LoadCliModule {}

async function main() {
  loadEnv();
  const csvPath = resolve(
    process.argv[2] ?? process.env.CSV_PATH ?? '../data/productos.csv',
  );

  await runMigrations(process.env.DATABASE_URL!);

  const app = await NestFactory.createApplicationContext(LoadCliModule, {
    logger: ['error', 'warn'],
  });
  try {
    const s = await app.get(ImportService).run(csvPath);

    console.log(`\nResumen de la carga — ${s.file}`);
    console.log(`Registros en el archivo: ${s.records}\n`);
    console.table({
      Categorías: {
        'en archivo': s.categories.inFile,
        nuevas: s.categories.inserted,
        'total en BD': s.categories.totalInDb,
      },
      SubCategorías: {
        'en archivo': s.subCategories.inFile,
        nuevas: s.subCategories.inserted,
        'total en BD': s.subCategories.totalInDb,
      },
      Productos: {
        'en archivo': s.products.valid,
        nuevas: s.products.inserted,
        'total en BD': s.products.totalInDb,
      },
      Usuarios: {
        'en archivo': '-',
        nuevas: s.users.inserted,
        'total en BD': s.users.total,
      },
    });
    console.log(
      `Productos válidos que ya existían (no se duplican): ${s.products.alreadyExisted}`,
    );
    console.log(
      `Filas reparadas: ${s.repaired} · Duplicadas exactas: ${s.duplicates} · Rechazadas: ${s.rejected.length}`,
    );
    if (s.rejected.length) {
      console.log(
        '\nFilas rechazadas (detalle completo en la tabla import_rows):',
      );
      console.table(
        s.rejected.map((r) => ({
          línea: r.lineNumber,
          id: r.sourceId,
          motivo: r.reasonCode,
          detalle: r.reason,
        })),
      );
    }
  } finally {
    await app.close();
  }
}

main().catch((err) => {
  new Logger('load').error(err instanceof Error ? err.stack : err);
  process.exit(1);
});
