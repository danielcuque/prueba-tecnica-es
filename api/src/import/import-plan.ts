import { parse } from 'csv-parse/sync';
import {
  CatalogProduct,
  CSV_HEADER,
  RejectionCode,
  validateCsvRecord,
} from './csv-row.validator';

export type ImportRowStatus =
  | 'LOADED' // válida (se inserta o ya existía en la BD)
  | 'REPAIRED' // válida tras una reparación segura
  | 'DUPLICATE' // copia exacta de una fila anterior del archivo
  | 'REJECTED'; // no cumple las reglas de negocio

export interface PlannedRow {
  lineNumber: number;
  sourceId: string | null;
  upcCode: string | null;
  status: ImportRowStatus;
  reasonCode: RejectionCode | 'DUPLICATE_ROW' | null;
  reason: string | null;
  raw: string;
}

export interface ImportPlan {
  rows: PlannedRow[];
  products: CatalogProduct[];
  categories: string[];
  subCategories: Array<{ code: string; categoryCode: string }>;
}

/** Clave para detectar filas exactamente iguales (ya normalizadas). */
function productKey(p: CatalogProduct): string {
  return JSON.stringify({
    ...p,
    dateAdded: p.dateAdded.getTime(),
    updatedDate: p.updatedDate.getTime(),
  });
}

/**
 * Lee el CSV y decide qué pasa con cada registro, sin tocar la BD.
 *  - UPC repetido con los mismos datos  -> DUPLICATE (se carga una sola vez)
 *  - UPC repetido con datos distintos   -> REJECTED/UPC_CONFLICT (gana la primera aparición)
 *  - El Id del archivo NO se usa como llave: viene repetido con productos distintos.
 */
export function buildImportPlan(csvContent: string): ImportPlan {
  const records = parse(csvContent, {
    bom: true,
    relax_column_count: true,
    skip_empty_lines: true,
    raw: true,
    info: true,
  }) as Array<{ record: string[]; raw: string; info: { lines: number } }>;

  const [header, ...body] = records;
  const headerFields = header?.record.map((h) => h.trim()) ?? [];
  if (headerFields.join(',') !== CSV_HEADER.join(',')) {
    throw new Error(
      `Encabezado inesperado. Se esperaba: ${CSV_HEADER.join(',')} — se encontró: ${headerFields.join(',')}`,
    );
  }

  const rows: PlannedRow[] = [];
  const products: CatalogProduct[] = [];
  const byUpc = new Map<string, { key: string; line: number }>();
  const subCategories = new Map<string, string>();

  for (const { record, raw, info } of body) {
    const base = {
      lineNumber: info.lines,
      sourceId: record[0]?.trim() || null,
      raw: raw.replace(/\r?\n$/, ''),
    };
    const result = validateCsvRecord(record);

    if (!result.ok) {
      rows.push({
        ...base,
        upcCode: record[2]?.trim() || null,
        status: 'REJECTED',
        reasonCode: result.reasonCode,
        reason: result.reason,
      });
      continue;
    }

    const { product } = result;
    const key = productKey(product);
    const previous = byUpc.get(product.upcCode);
    if (previous) {
      const exact = previous.key === key;
      rows.push({
        ...base,
        upcCode: product.upcCode,
        status: exact ? 'DUPLICATE' : 'REJECTED',
        reasonCode: exact ? 'DUPLICATE_ROW' : 'UPC_CONFLICT',
        reason: exact
          ? `Fila idéntica a la línea ${previous.line}; se carga una sola vez`
          : `El UpcCode ${product.upcCode} ya fue usado por otro producto en la línea ${previous.line}`,
      });
      continue;
    }

    byUpc.set(product.upcCode, { key, line: info.lines });
    products.push(product);
    subCategories.set(product.subCategoryCode, product.categoryCode);
    rows.push({
      ...base,
      upcCode: product.upcCode,
      status: result.repaired ? 'REPAIRED' : 'LOADED',
      reasonCode: null,
      reason: result.warning ?? null,
    });
  }

  return {
    rows,
    products,
    categories: [...new Set(products.map((p) => p.categoryCode))].sort(),
    subCategories: [...subCategories.entries()]
      .map(([code, categoryCode]) => ({ code, categoryCode }))
      .sort((a, b) => a.code.localeCompare(b.code)),
  };
}
