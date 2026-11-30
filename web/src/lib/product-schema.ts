import { z } from "zod";

/** Dígito verificador UPC-A (misma regla que la API). */
export function hasValidUpcCheckDigit(value: string): boolean {
  if (!/^\d{12}$/.test(value)) return false;
  const digits = [...value].map(Number);
  let sum = 0;
  for (let i = 0; i < 11; i++) sum += i % 2 === 0 ? digits[i] * 3 : digits[i];
  return (10 - (sum % 10)) % 10 === digits[11];
}

/**
 * Validación del formulario en el Front (respuesta inmediata al usuario).
 * La API vuelve a validar todo: el Front nunca es la única barrera.
 */
export const productSchema = z.object({
  upcCode: z
    .string()
    .trim()
    .min(1, "El UPC es obligatorio")
    .regex(/^\d{12}$/, "El UPC debe tener exactamente 12 dígitos")
    .refine(hasValidUpcCheckDigit, "El UPC no es válido (dígito verificador incorrecto)"),
  upcDescription: z.string().trim().max(255, "Máximo 255 caracteres"),
  categoryCode: z.string().trim().min(1, "La categoría es obligatoria"),
  subCategoryCode: z.string().trim().min(1, "La subcategoría es obligatoria"),
});

export type ProductInput = z.infer<typeof productSchema>;
