import { Skeleton } from "@/components/ui/skeleton"

/**
 * Se muestra al instante al navegar entre módulos mientras el servidor obtiene los datos
 * de la API (y, en desarrollo, mientras Next compila la ruta por primera vez).
 */
export default function Loading() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Cargando…</span>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="rounded-xl border bg-card p-4">
        <Skeleton className="h-9 w-full" />
        <div className="mt-4 flex flex-col gap-3">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    </div>
  )
}
