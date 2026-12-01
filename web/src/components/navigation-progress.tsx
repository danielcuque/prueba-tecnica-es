"use client"

import { useEffect, useState } from "react"
import { usePathname, useSearchParams } from "next/navigation"

/**
 * Barra de progreso superior que aparece en el mismo instante del clic en un enlace interno
 * y se oculta cuando la nueva ruta ya está en pantalla.
 *
 * Complementa a los loading.tsx: estos dependen de que el servidor responda (y en `next dev`
 * la primera visita a una ruta espera a que se compile), mientras que la barra es 100% del
 * navegador, así que el clic siempre tiene respuesta visual.
 */
export function NavigationProgress() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(false)

  // La navegación terminó: cambió la ruta o los parámetros.
  useEffect(() => {
    setLoading(false)
  }, [pathname, searchParams])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const anchor = (event.target as Element | null)?.closest("a")
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return

      const url = new URL(anchor.href, window.location.href)
      const sameOrigin = url.origin === window.location.origin
      const samePage = url.pathname === window.location.pathname && url.search === window.location.search
      if (sameOrigin && !samePage) setLoading(true)
    }
    document.addEventListener("click", onClick, true)
    return () => document.removeEventListener("click", onClick, true)
  }, [])

  if (!loading) return null
  return (
    <div
      role="progressbar"
      aria-label="Cargando página"
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden bg-primary/20"
    >
      <div className="h-full w-1/3 animate-[nav-progress_1.1s_ease-in-out_infinite] bg-primary" />
    </div>
  )
}
