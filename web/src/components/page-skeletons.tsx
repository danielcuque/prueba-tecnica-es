import { Skeleton } from "@/components/ui/skeleton"

/**
 * Esqueletos de carga por tipo de página. Se muestran al instante al navegar mientras el
 * servidor obtiene los datos de la API (y, en desarrollo, mientras Next compila la ruta).
 */
function Busy({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={className} aria-busy="true" aria-live="polite">
      <span className="sr-only">Cargando…</span>
      {children}
    </div>
  )
}

function Heading({ action = false }: { action?: boolean }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {action && <Skeleton className="h-9 w-40" />}
    </div>
  )
}

export function TableSkeleton({ rows = 10, action = false }: { rows?: number; action?: boolean }) {
  return (
    <Busy className="flex flex-col gap-6">
      <Heading action={action} />
      <div className="rounded-xl border bg-card">
        <div className="flex gap-3 border-b p-4">
          <Skeleton className="h-9 flex-1" />
          <Skeleton className="hidden h-9 w-60 sm:block" />
        </div>
        <Skeleton className="h-10 rounded-none" />
        <div className="divide-y">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex items-center gap-6 px-4 py-3">
              <Skeleton className="h-4 flex-[3]" />
              <Skeleton className="h-4 flex-[2]" />
              <Skeleton className="hidden h-5 flex-1 rounded-full md:block" />
              <Skeleton className="hidden h-5 flex-[1.5] rounded-full md:block" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      </div>
    </Busy>
  )
}

export function FormSkeleton() {
  return (
    <Busy className="mx-auto w-full max-w-3xl">
      <div className="rounded-xl border bg-card p-6">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="mt-6 flex flex-col gap-6">
          {Array.from({ length: 2 }, (_, i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-3 w-72 max-w-full" />
            </div>
          ))}
          <div className="grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-8 flex justify-end gap-2 border-t pt-4">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </div>
      </div>
    </Busy>
  )
}

export function DetailSkeleton() {
  return (
    <Busy className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Skeleton className="h-8 w-36" />
      <div className="rounded-xl border bg-card p-6">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-7 w-72 max-w-full" />
            <Skeleton className="h-4 w-36" />
          </div>
          <Skeleton className="h-8 w-40" />
        </div>
        <div className="mt-6 grid gap-x-6 gap-y-4 border-t pt-6 sm:grid-cols-[10rem_1fr]">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="contents">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          ))}
        </div>
      </div>
    </Busy>
  )
}

export function CardsSkeleton({ cards = 5 }: { cards?: number }) {
  return (
    <Busy className="flex flex-col gap-6">
      <Heading />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="rounded-xl border bg-card p-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-2 h-4 w-48" />
            <div className="mt-5 flex flex-col gap-3">
              {Array.from({ length: 3 }, (_, j) => (
                <div key={j} className="flex items-center justify-between">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-5 w-8 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Busy>
  )
}

export function ImportLogSkeleton() {
  return (
    <Busy className="flex flex-col gap-6">
      <Heading />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="rounded-xl border bg-card p-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="mt-3 h-8 w-14" />
          </div>
        ))}
      </div>
      <TableRowsOnly />
    </Busy>
  )
}

function TableRowsOnly() {
  return (
    <div className="rounded-xl border bg-card">
      <div className="border-b p-4">
        <Skeleton className="h-9 w-full" />
      </div>
      <div className="divide-y">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-6 px-4 py-3">
            <Skeleton className="h-4 w-10" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 flex-1" />
          </div>
        ))}
      </div>
    </div>
  )
}
