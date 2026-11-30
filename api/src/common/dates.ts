/** Formato acordado para la API: ISO 8601 UTC sin milisegundos (YYYY-MM-DDTHH:mm:ssZ). */
export function toIsoUtc(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

const ISO_UTC = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

/**
 * Interpreta estrictamente YYYY-MM-DDTHH:mm:ssZ. Devuelve null si el formato
 * no coincide o si la fecha no existe (ej. 2026-02-30, que `new Date` "corrige" a marzo).
 */
export function parseIsoUtc(value: string): Date | null {
  const match = ISO_UTC.exec(value);
  if (!match) return null;
  const [y, mo, d, h, mi, s] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  const sameParts =
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === mo - 1 &&
    date.getUTCDate() === d &&
    date.getUTCHours() === h &&
    date.getUTCMinutes() === mi &&
    date.getUTCSeconds() === s;
  return sameParts ? date : null;
}
