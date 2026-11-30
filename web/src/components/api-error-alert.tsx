import { AlertCircle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import type { ApiErrorBody } from "@/lib/types"

/** Muestra un error de la API con su requestId para que soporte lo ubique en el log. */
export function ApiErrorAlert({ error }: { error: Pick<ApiErrorBody, "message" | "requestId"> }) {
  return (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>No se pudo completar la operación</AlertTitle>
      <AlertDescription>
        <p>{error.message}</p>
        {error.requestId && (
          <p className="font-mono text-xs">Código de referencia: {error.requestId}</p>
        )}
      </AlertDescription>
    </Alert>
  )
}
