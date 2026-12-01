import { cn } from "cn"
import { categoryColor } from "@/lib/category-colors"

/** Punto con el color de la categoría. */
export function CategoryDot({ code, className }: { code: string; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", categoryColor(code).dot, className)} />
}

/** Chip de categoría: color propio de la categoría. */
export function CategoryChip({ code, name }: { code: string; name: string }) {
  return (
    <span
      title={code}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        categoryColor(code).chip
      )}
    >
      <CategoryDot code={code} />
      {name}
    </span>
  )
}

/** Chip de subcategoría: neutro, solo el punto hereda el color de su categoría. */
export function SubCategoryChip({ code, name, categoryCode }: { code: string; name: string; categoryCode: string }) {
  return (
    <span
      title={code}
      className="inline-flex items-center gap-1.5 rounded-full border bg-background px-2 py-0.5 text-xs whitespace-nowrap text-foreground"
    >
      <CategoryDot code={categoryCode} className="size-1.5" />
      {name}
    </span>
  )
}
