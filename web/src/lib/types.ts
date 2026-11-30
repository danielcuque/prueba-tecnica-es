export type Role = "admin" | "manager";

export interface SessionUser {
  id: number;
  username: string;
  role: Role;
}

export interface Product {
  id: number;
  sourceId: number | null;
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  categoryName: string;
  subCategoryCode: string;
  subCategoryName: string;
  /** ISO 8601 UTC, ej. 2026-01-15T14:30:00Z */
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

export interface Category {
  code: string;
  name: string;
}

export interface SubCategory {
  code: string;
  name: string;
  categoryCode: string;
}

/** Forma de los errores que devuelve la API. */
export interface ApiErrorBody {
  statusCode: number;
  message: string;
  errors?: Record<string, string[]>;
  meta?: { existingProductId?: number };
  requestId?: string;
}

export type FieldErrors = Partial<Record<string, string[]>>;

/** Resultado de una Server Action consumida por un formulario. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | {
      ok: false;
      message: string;
      fieldErrors?: FieldErrors;
      requestId?: string;
      /** Id del producto que ya usa el UPC (409). */
      existingProductId?: number;
    };

/** GET /categories (con conteos). */
export interface CategorySummary {
  code: string;
  name: string;
  subCategoryCount: number;
  productCount: number;
}

/** GET /categories/:code/subcategories (con conteo de productos). */
export interface SubCategorySummary {
  code: string;
  name: string;
  categoryCode: string;
  productCount: number;
}
