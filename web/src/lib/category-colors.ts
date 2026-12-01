/**
 * Color estable por categoría: identidad visual del dominio en tablas, filtros y tarjetas.
 * Las clases van completas (no interpoladas) para que Tailwind las incluya en el build.
 */
export interface CategoryColor {
  /** Chip de la categoría: fondo claro + texto oscuro del mismo tono. */
  chip: string
  /** Punto de color. */
  dot: string
  /** Acento (borde) para tarjetas. */
  accent: string
}

const COLORS: Record<string, CategoryColor> = {
  BEB: {
    chip: "bg-sky-50 text-sky-800 ring-sky-200",
    dot: "bg-sky-500",
    accent: "border-t-sky-500",
  },
  LAC: {
    chip: "bg-indigo-50 text-indigo-800 ring-indigo-200",
    dot: "bg-indigo-500",
    accent: "border-t-indigo-500",
  },
  LIM: {
    chip: "bg-teal-50 text-teal-800 ring-teal-200",
    dot: "bg-teal-500",
    accent: "border-t-teal-500",
  },
  PAN: {
    chip: "bg-amber-50 text-amber-800 ring-amber-200",
    dot: "bg-amber-500",
    accent: "border-t-amber-500",
  },
  SNK: {
    chip: "bg-rose-50 text-rose-800 ring-rose-200",
    dot: "bg-rose-500",
    accent: "border-t-rose-500",
  },
}

const FALLBACK: CategoryColor = {
  chip: "bg-muted text-foreground ring-border",
  dot: "bg-muted-foreground",
  accent: "border-t-muted-foreground",
}

export function categoryColor(code: string): CategoryColor {
  return COLORS[code.toUpperCase()] ?? FALLBACK
}
