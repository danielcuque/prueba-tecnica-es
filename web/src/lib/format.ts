const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

/**
 * Fecha legible para pantalla: "2026-01-15T14:30:00Z" -> "15 ene 2026, 14:30 UTC".
 *
 * La API recibe y devuelve ISO 8601 UTC (lo exige el enunciado); este formato es solo de
 * presentación. Se arma a mano y en UTC para que servidor y navegador produzcan exactamente
 * el mismo texto (sin diferencias de zona horaria o de idioma al hidratar).
 */
export function formatUtc(iso: string, { withZone = true }: { withZone?: boolean } = {}): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso)
  if (!match) return iso
  const [, year, month, day, hour, minute] = match
  const text = `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}, ${hour}:${minute}`
  return withZone ? `${text} UTC` : text
}
