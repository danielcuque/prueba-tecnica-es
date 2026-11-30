/** UPC-A: exactamente 12 dígitos (puede empezar con 0). */
export function isValidUpcFormat(value: string): boolean {
  return /^\d{12}$/.test(value);
}

/**
 * Dígito verificador UPC-A: (3 × suma de posiciones impares + suma de posiciones pares)
 * sobre los primeros 11 dígitos; el 12.º debe ser (10 − suma mod 10) mod 10.
 */
export function expectedUpcCheckDigit(first11: string): number {
  const digits = [...first11].map(Number);
  let sum = 0;
  for (let i = 0; i < 11; i++) sum += i % 2 === 0 ? digits[i] * 3 : digits[i];
  return (10 - (sum % 10)) % 10;
}

export function hasValidUpcCheckDigit(value: string): boolean {
  if (!isValidUpcFormat(value)) return false;
  return expectedUpcCheckDigit(value.slice(0, 11)) === Number(value[11]);
}
