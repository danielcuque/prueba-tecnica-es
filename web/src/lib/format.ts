/** "2026-01-15T14:30:00Z" -> "2026-01-15 14:30 UTC" (sin conversión de zona horaria). */
export function formatUtc(iso: string): string {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(iso);
  return match ? `${match[1]} ${match[2]} UTC` : iso;
}
