"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

/** Aviso cuando un manager intenta abrir una pantalla de escritura por URL. */
export function ForbiddenToast() {
  const router = useRouter()
  useEffect(() => {
    toast.error("Tu rol no tiene permiso para crear, editar ni eliminar productos.")
    router.replace("/products")
  }, [router])
  return null
}
