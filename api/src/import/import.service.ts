import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, count, eq } from 'drizzle-orm';
import { readFile } from 'node:fs/promises';
import type { Database } from '../database/database.module';
import { DRIZZLE } from '../database/database.module';
import {
  categories,
  importRows,
  products,
  subCategories,
} from '../database/schema';
import { UsersService } from '../users/users.service';
import { CATEGORY_NAMES, SUB_CATEGORY_NAMES } from './catalog-names';
import { buildImportPlan, PlannedRow } from './import-plan';

export interface ImportSummary {
  file: string;
  records: number;
  categories: { inFile: number; inserted: number; totalInDb: number };
  subCategories: { inFile: number; inserted: number; totalInDb: number };
  products: {
    valid: number;
    inserted: number;
    alreadyExisted: number;
    totalInDb: number;
  };
  repaired: number;
  duplicates: number;
  rejected: Array<
    Pick<
      PlannedRow,
      'lineNumber' | 'sourceId' | 'upcCode' | 'reasonCode' | 'reason'
    >
  >;
  users: { inserted: number; total: number };
}

@Injectable()
export class ImportService {
  private readonly logger = new Logger(ImportService.name);

  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly usersService: UsersService,
  ) {}

  /**
   * Carga inicial idempotente, todo en una transacción:
   *  - categorías, subcategorías, productos y usuarios usan ON CONFLICT DO NOTHING:
   *    re-ejecutar no duplica ni sobrescribe cambios hechos desde la aplicación.
   *  - import_rows se reemplaza con el resultado de esta ejecución (bitácora).
   */
  async run(csvPath: string): Promise<ImportSummary> {
    const content = await readFile(csvPath, 'utf8');
    const plan = buildImportPlan(content);

    return this.db.transaction(async (tx) => {
      const insertedCategories = plan.categories.length
        ? await tx
            .insert(categories)
            .values(
              plan.categories.map((code) => ({
                code,
                name: CATEGORY_NAMES[code] ?? code,
              })),
            )
            .onConflictDoNothing()
            .returning({ code: categories.code })
        : [];

      const insertedSubCategories = plan.subCategories.length
        ? await tx
            .insert(subCategories)
            .values(
              plan.subCategories.map((s) => ({
                code: s.code,
                name: SUB_CATEGORY_NAMES[s.code] ?? s.code,
                categoryCode: s.categoryCode,
              })),
            )
            .onConflictDoNothing()
            .returning({ code: subCategories.code })
        : [];

      // Si una categoría se creó antes sin nombre (nombre = código), se completa.
      // Un nombre ya personalizado no se toca.
      for (const code of plan.categories) {
        const name = CATEGORY_NAMES[code];
        if (name) {
          await tx
            .update(categories)
            .set({ name })
            .where(and(eq(categories.code, code), eq(categories.name, code)));
        }
      }
      for (const { code } of plan.subCategories) {
        const name = SUB_CATEGORY_NAMES[code];
        if (name) {
          await tx
            .update(subCategories)
            .set({ name })
            .where(
              and(eq(subCategories.code, code), eq(subCategories.name, code)),
            );
        }
      }

      const insertedProducts = plan.products.length
        ? await tx
            .insert(products)
            .values(
              // La categoría no se guarda en products: se deriva de la subcategoría.
              plan.products.map((p) => ({
                sourceId: p.sourceId,
                upcCode: p.upcCode,
                upcDescription: p.upcDescription,
                subCategoryCode: p.subCategoryCode,
                dateAdded: p.dateAdded,
                updatedDate: p.updatedDate,
                addedBy: p.addedBy,
                modifiedBy: p.modifiedBy,
              })),
            )
            .onConflictDoNothing({ target: products.upcCode })
            .returning({ upcCode: products.upcCode })
        : [];

      await tx.delete(importRows);
      if (plan.rows.length) await tx.insert(importRows).values(plan.rows);

      const userResult = await this.usersService.seedDefaultUsers(tx);

      // Secuencial: una transacción usa una sola conexión.
      const [cat] = await tx.select({ n: count() }).from(categories);
      const [sub] = await tx.select({ n: count() }).from(subCategories);
      const [prod] = await tx.select({ n: count() }).from(products);

      const summary: ImportSummary = {
        file: csvPath,
        records: plan.rows.length,
        categories: {
          inFile: plan.categories.length,
          inserted: insertedCategories.length,
          totalInDb: cat.n,
        },
        subCategories: {
          inFile: plan.subCategories.length,
          inserted: insertedSubCategories.length,
          totalInDb: sub.n,
        },
        products: {
          valid: plan.products.length,
          inserted: insertedProducts.length,
          alreadyExisted: plan.products.length - insertedProducts.length,
          totalInDb: prod.n,
        },
        repaired: plan.rows.filter((r) => r.status === 'REPAIRED').length,
        duplicates: plan.rows.filter((r) => r.status === 'DUPLICATE').length,
        rejected: plan.rows
          .filter((r) => r.status === 'REJECTED')
          .map(({ lineNumber, sourceId, upcCode, reasonCode, reason }) => ({
            lineNumber,
            sourceId,
            upcCode,
            reasonCode,
            reason,
          })),
        users: userResult,
      };
      this.logger.log(
        `Carga completada: ${summary.products.inserted} productos nuevos, ${summary.rejected.length} rechazados`,
      );
      return summary;
    });
  }
}
