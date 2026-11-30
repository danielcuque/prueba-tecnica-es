import { Inject, Injectable } from '@nestjs/common';
import { asc, max } from 'drizzle-orm';
import type { Database } from '../database/database.module';
import { DRIZZLE } from '../database/database.module';
import { importRows } from '../database/schema';

export interface ImportRowRecord {
  lineNumber: number;
  sourceId: string | null;
  upcCode: string | null;
  status: string;
  reasonCode: string | null;
  reason: string | null;
  raw: string;
}

/** Lectura de la bitácora de la última carga (tabla import_rows). */
@Injectable()
export class ImportRowsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  findAll(): Promise<ImportRowRecord[]> {
    return this.db
      .select({
        lineNumber: importRows.lineNumber,
        sourceId: importRows.sourceId,
        upcCode: importRows.upcCode,
        status: importRows.status,
        reasonCode: importRows.reasonCode,
        reason: importRows.reason,
        raw: importRows.raw,
      })
      .from(importRows)
      .orderBy(asc(importRows.lineNumber));
  }

  async lastImportedAt(): Promise<Date | null> {
    const [row] = await this.db
      .select({ at: max(importRows.importedAt) })
      .from(importRows);
    return row?.at ?? null;
  }
}
