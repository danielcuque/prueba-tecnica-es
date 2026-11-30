import { z } from "zod";

/**
 * Dígito verificador UPC-A (misma regla que la API): se suman los dígitos en posición
 * impar × 3 más los de posición par (de los primeros 11); el 12.º es lo que falta
 * para llegar a la siguiente decena.
 */
export function expectedUpcCheckDigit(first11: string): number {
  const digits = [...first11].map(Number);
  let sum = 0;
  for (let i = 0; i < 11; i++) sum += i % 2 === 0 ? digits[i] * 3 : digits[i];
  return (10 - (sum % 10)) % 10;
}

export function hasValidUpcCheckDigit(value: string): boolean {
  if (!/^\d{12}$/.test(value)) return false;
  return expectedUpcCheckDigit(value.slice(0, 11)) === Number(value[11]);
}

/**
 * Validación del formulario en el Front (respuesta inmediata al usuario).
 * La API vuelve a validar todo: el Front nunca es la única barrera.
 */
export const productSchema = z.object({
  upcCode: z
    .string()
    .trim()
    .min(1, "El código UPC es obligatorio")
    .regex(/^\d{12}$/, "El código UPC debe tener exactamente 12 dígitos")
    .refine(hasValidUpcCheckDigit, (value) => ({
      message: `El código UPC no es válido: el último dígito (verificador) debería ser ${expectedUpcCheckDigit(value.slice(0, 11))}`,
    })),
  upcDescription: z.string().trim().max(255, "La descripción admite máximo 255 caracteres"),
  categoryCode: z.string().trim().min(1, "La categoría es obligatoria"),
  subCategoryCode: z.string().trim().min(1, "La subcategoría es obligatoria"),
});

export type ProductInput = z.infer<typeof productSchema>;
