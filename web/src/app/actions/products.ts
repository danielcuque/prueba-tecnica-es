"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, type ApiResult } from "@/lib/api";
import { productSchema, type ProductInput } from "@/lib/product-schema";
import type { ActionResult, FieldErrors, Product, SubCategory } from "@/lib/types";

/**
 * Las mutaciones se ejecutan en el servidor de Next.js, que agrega el token de la
 * cookie httpOnly en el header Authorization. El navegador nunca ve el token.
 * Solo se envían los campos editables: la auditoría la fija la API.
 */
function toActionError<T>(result: Extract<ApiResult<T>, { ok: false }>): ActionResult<never> {
  const messages: Record<number, string> = {
    401: "Tu sesión expiró. Vuelve a iniciar sesión.",
    403: "Tu rol no tiene permiso para esta operación.",
  };
  return {
    ok: false,
    message: messages[result.status] ?? result.error.message,
    fieldErrors: result.error.errors,
    requestId: result.error.requestId,
    existingProductId: result.error.meta?.existingProductId,
  };
}

function validate(input: ProductInput): ActionResult<ProductInput> {
  const parsed = productSchema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data };
  return {
    ok: false,
    message: "Revisa los campos marcados",
    fieldErrors: parsed.error.flatten().fieldErrors as FieldErrors,
  };
}

export async function createProductAction(input: ProductInput): Promise<ActionResult<Product>> {
  const valid = validate(input);
  if (!valid.ok) return valid;
  const result = await apiFetch<Product>("/products", { method: "POST", body: valid.data });
  if (!result.ok) return toActionError(result);
  revalidatePath("/products");
  return { ok: true, data: result.data };
}

export async function updateProductAction(
  id: number,
  input: ProductInput,
): Promise<ActionResult<Product>> {
  const valid = validate(input);
  if (!valid.ok) return valid;
  const result = await apiFetch<Product>(`/products/${id}`, { method: "PUT", body: valid.data });
  if (!result.ok) return toActionError(result);
  revalidatePath("/products");
  revalidatePath(`/products/${id}`);
  return { ok: true, data: result.data };
}

export async function deleteProductAction(id: number): Promise<ActionResult> {
  const result = await apiFetch<void>(`/products/${id}`, { method: "DELETE" });
  if (!result.ok) return toActionError(result);
  revalidatePath("/products");
  return { ok: true, data: undefined };
}

/** HU-E3: subcategorías de la categoría elegida (selección dependiente). */
export async function getSubCategoriesAction(
  categoryCode: string,
): Promise<ActionResult<SubCategory[]>> {
  const result = await apiFetch<SubCategory[]>(
    `/categories/${encodeURIComponent(categoryCode)}/subcategories`,
  );
  return result.ok ? { ok: true, data: result.data } : toActionError(result);
}
