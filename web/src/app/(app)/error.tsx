"use client"

import { AlertCircle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 py-10">
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>Ocurrió un error inesperado</AlertTitle>
        <AlertDescription>
          Intenta de nuevo. Si persiste, comparte este código con soporte:{" "}
          <span className="font-mono">{error.digest ?? "sin código"}</span>
        </AlertDescription>
      </Alert>
      <Button onClick={reset} className="self-start">
        Reintentar
      </Button>
    </div>
  )
}
