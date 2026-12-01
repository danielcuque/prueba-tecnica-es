const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

/**
 * Fecha tal como la pide el enunciado (HU-02, Definition of Done): ISO 8601 UTC sin
 * milisegundos, ej. "2026-01-15T14:30:00Z". La API ya la entrega así; se normaliza por si acaso.
 */
export function formatUtc(iso: string): string {
  return iso.replace(/\.\d{3}Z$/, "Z")
}

/**
 * Versión legible solo como ayuda (tooltip): "15 ene 2026, 14:30 UTC".
 * Se arma a mano y en UTC para que servidor y navegador generen el mismo texto.
 */
export function formatUtcReadable(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso)
  if (!match) return iso
  const [, year, month, day, hour, minute] = match
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}, ${hour}:${minute} UTC`
}
