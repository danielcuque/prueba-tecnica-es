import { parseIsoUtc } from '../common/dates';
import { hasValidUpcCheckDigit, isValidUpcFormat } from '../common/upc';

export const CSV_HEADER = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

/** Índice de la única columna de texto libre (donde puede aparecer una coma sin comillas). */
const DESCRIPTION_INDEX = 1;

export type RejectionCode =
  | 'COLUMN_COUNT'
  | 'INVALID_ID'
  | 'MISSING_FIELD'
  | 'INVALID_UPC'
  | 'INVALID_UPC_CHECK_DIGIT'
  | 'SUBCATEGORY_MISMATCH'
  | 'INVALID_DATE'
  | 'INVALID_AUDIT_DATES'
  | 'UPC_CONFLICT';

export interface CatalogProduct {
  sourceId: number;
  upcDescription: string;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

export type RowValidation =
  | { ok: true; product: CatalogProduct; repaired: boolean; warning?: string }
  | { ok: false; reasonCode: RejectionCode; reason: string };

const reject = (reasonCode: RejectionCode, reason: string): RowValidation => ({
  ok: false,
  reasonCode,
  reason,
});

/**
 * Repara una fila con columnas de más SOLO si la causa es una coma sin comillas en
 * la descripción: es la única columna de texto libre, así que las columnas sobrantes
 * se vuelven a unir en ella. Si después la fila no es válida, se rechaza igual.
 */
function normalizeColumnCount(fields: string[]): string[] | null {
  const extra = fields.length - CSV_HEADER.length;
  if (extra < 0) return null;
  if (extra === 0) return fields;
  const description = fields
    .slice(DESCRIPTION_INDEX, DESCRIPTION_INDEX + extra + 1)
    .join(',');
  return [
    ...fields.slice(0, DESCRIPTION_INDEX),
    description,
    ...fields.slice(DESCRIPTION_INDEX + extra + 1),
  ];
}

/**
 * Valida y normaliza un registro del CSV. Función pura (sin BD) para poder probarla.
 *
 * Normalizaciones seguras (no cambian el significado del dato):
 *  - trim de todos los campos
 *  - códigos de categoría/subcategoría en mayúsculas
 *  - reparación de coma sin comillas en la descripción
 *
 * Todo lo demás se rechaza con un motivo: no se "adivinan" datos de negocio.
 */
export function validateCsvRecord(fields: string[]): RowValidation {
  const normalized = normalizeColumnCount(fields);
  if (!normalized) {
    return reject(
      'COLUMN_COUNT',
      `Se esperaban ${CSV_HEADER.length} columnas y la fila tiene ${fields.length}`,
    );
  }
  const repaired = normalized !== fields;

  const [
    rawId,
    rawDescription,
    rawUpc,
    rawCategory,
    rawSubCategory,
    rawDateAdded,
    rawUpdatedDate,
    rawAddedBy,
    rawModifiedBy,
  ] = normalized.map((v) => v.trim());

  if (!/^\d+$/.test(rawId)) {
    return reject('INVALID_ID', `Id "${rawId}" no es un entero`);
  }

  const required: Array<[string, string]> = [
    ['UpcCode', rawUpc],
    ['CategoryCode', rawCategory],
    ['SubCategoryCode', rawSubCategory],
    ['DateAdded', rawDateAdded],
    ['UpdatedDate', rawUpdatedDate],
    ['AddedBy', rawAddedBy],
    ['ModifiedBy', rawModifiedBy],
  ];
  const missing = required.filter(([, v]) => v === '').map(([k]) => k);
  if (missing.length) {
    return reject(
      'MISSING_FIELD',
      `Campos obligatorios vacíos: ${missing.join(', ')}`,
    );
  }

  if (!isValidUpcFormat(rawUpc)) {
    return reject(
      'INVALID_UPC',
      `UpcCode "${rawUpc}" no tiene exactamente 12 dígitos numéricos`,
    );
  }
  if (!hasValidUpcCheckDigit(rawUpc)) {
    return reject(
      'INVALID_UPC_CHECK_DIGIT',
      `UpcCode "${rawUpc}" tiene un dígito verificador inválido`,
    );
  }

  const categoryCode = rawCategory.toUpperCase();
  const subCategoryCode = rawSubCategory.toUpperCase();
  if (!subCategoryCode.startsWith(`${categoryCode}-`)) {
    return reject(
      'SUBCATEGORY_MISMATCH',
      `La SubCategoría ${subCategoryCode} no pertenece a la Categoría ${categoryCode}`,
    );
  }

  const dateAdded = parseIsoUtc(rawDateAdded);
  if (!dateAdded) {
    return reject(
      'INVALID_DATE',
      `DateAdded "${rawDateAdded}" no es una fecha válida en formato YYYY-MM-DDTHH:mm:ssZ`,
    );
  }
  const updatedDate = parseIsoUtc(rawUpdatedDate);
  if (!updatedDate) {
    return reject(
      'INVALID_DATE',
      `UpdatedDate "${rawUpdatedDate}" no es una fecha válida en formato YYYY-MM-DDTHH:mm:ssZ`,
    );
  }
  if (updatedDate < dateAdded) {
    return reject(
      'INVALID_AUDIT_DATES',
      `UpdatedDate (${rawUpdatedDate}) es anterior a DateAdded (${rawDateAdded})`,
    );
  }

  return {
    ok: true,
    repaired,
    warning: repaired
      ? 'Coma sin comillas en UpcDescription: se unieron las columnas sobrantes'
      : undefined,
    product: {
      sourceId: Number(rawId),
      upcDescription: rawDescription,
      upcCode: rawUpc,
      categoryCode,
      subCategoryCode,
      dateAdded,
      updatedDate,
      addedBy: rawAddedBy,
      modifiedBy: rawModifiedBy,
    },
  };
}
