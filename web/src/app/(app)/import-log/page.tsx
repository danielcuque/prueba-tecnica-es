import { redirect } from "next/navigation"
import { ApiErrorAlert } from "@/components/api-error-alert"
import { ImportLogTable, type ImportRow, type ImportSummary } from "@/components/import-log-table"
import { apiFetch } from "@/lib/api"
import { formatUtc } from "@/lib/format"
import { requireUser } from "@/lib/session"

interface ImportLogResponse {
  importedAt: string | null
  summary: ImportSummary
  rows: ImportRow[]
}

export default async function ImportLogPage() {
  await requireUser()
  const result = await apiFetch<ImportLogResponse>("/import/rows")
  if (!result.ok && result.status === 401) redirect("/session-expired")

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Bitácora de carga</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Resultado de la última carga de <span className="font-mono">data/productos.csv</span>. Ningún registro
          del archivo se pierde: las filas que no cumplen las reglas quedan aquí con su motivo.
        </p>
        {result.ok && (
          <p className="mt-1 text-xs text-muted-foreground">
            {result.data.importedAt
              ? `Última carga: ${formatUtc(result.data.importedAt)}`
              : "Todavía no se ha ejecutado la carga inicial."}
          </p>
        )}
      </div>
      {result.ok ? (
        <ImportLogTable rows={result.data.rows} summary={result.data.summary} />
      ) : (
        <ApiErrorAlert error={result.error} />
      )}
    </div>
  )
}
