import { toIsoUtc } from '../common/dates';
import type { ImportRowStatus } from './import-plan';
import type { ImportRowRecord } from './import-rows.repository';

export interface ImportLogSummary {
  total: number;
  loaded: number;
  repaired: number;
  duplicate: number;
  rejected: number;
}

export interface ImportLogResponse {
  importedAt: string | null;
  summary: ImportLogSummary;
  rows: Array<ImportRowRecord & { status: ImportRowStatus }>;
}

/** Arma la respuesta de GET /import/rows. Función pura (se prueba sin BD). */
export function buildImportLog(
  rows: ImportRowRecord[],
  importedAt: Date | null,
): ImportLogResponse {
  const countOf = (status: ImportRowStatus) =>
    rows.filter((r) => r.status === status).length;
  return {
    importedAt: importedAt ? toIsoUtc(importedAt) : null,
    summary: {
      total: rows.length,
      loaded: countOf('LOADED'),
      repaired: countOf('REPAIRED'),
      duplicate: countOf('DUPLICATE'),
      rejected: countOf('REJECTED'),
    },
    rows: rows as Array<ImportRowRecord & { status: ImportRowStatus }>,
  };
}
