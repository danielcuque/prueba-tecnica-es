"use client"

import { useDeferredValue, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useVirtualizer } from "@tanstack/react-virtual"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronsUpDown,
  Eye,
  Pencil,
  Search,
} from "lucide-react"
import { cn } from "cn"
import { DeleteProductButton } from "@/components/delete-product-button"
import { CategoryChip, CategoryDot, SubCategoryChip } from "@/components/category-chip"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatUtc, formatUtcReadable } from "@/lib/format"
import type { Product } from "@/lib/types"

type SortKey = keyof Pick<
  Product,
  "upcDescription" | "upcCode" | "categoryName" | "subCategoryName" | "dateAdded" | "updatedDate"
>

const COLUMNS: Array<{ key: SortKey; label: string; className?: string }> = [
  { key: "upcDescription", label: "Descripción" },
  { key: "upcCode", label: "Código UPC" },
  { key: "categoryName", label: "Categoría" },
  { key: "subCategoryName", label: "Subcategoría" },
  { key: "dateAdded", label: "Fecha de alta", className: "hidden lg:table-cell" },
  { key: "updatedDate", label: "Fecha de modificación", className: "hidden md:table-cell" },
]

/** Alto estimado de una fila; el virtualizador mide la real al renderizar. */
const ROW_HEIGHT = 49

export function ProductsTable({
  products,
  isAdmin,
  initialCategory,
  initialQuery,
}: {
  products: Product[]
  isAdmin: boolean
  /** Filtros iniciales desde la URL (?category=BEB&q=Agua), ej. al llegar desde Categorías. */
  initialCategory?: string
  initialQuery?: string
}) {
  const [query, setQuery] = useState(initialQuery ?? "")
  const [category, setCategory] = useState<string | null>(initialCategory ?? null)
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "updatedDate",
    dir: "desc",
  })
  // El filtro es local (sin peticiones por tecla), así que no hace falta debounce;
  // useDeferredValue mantiene fluido el input mientras se recalcula la tabla.
  const deferredQuery = useDeferredValue(query)
  const scrollRef = useRef<HTMLDivElement>(null)

  const categories = useMemo(() => {
    const byCode = new Map<string, { code: string; name: string; count: number }>()
    for (const p of products) {
      const entry = byCode.get(p.categoryCode) ?? { code: p.categoryCode, name: p.categoryName, count: 0 }
      entry.count++
      byCode.set(p.categoryCode, entry)
    }
    return [...byCode.values()].sort((a, b) => a.name.localeCompare(b.name, "es"))
  }, [products])

  const rows = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase()
    const filtered = products.filter(
      (p) =>
        (!category || p.categoryCode === category) &&
        (!q ||
          p.upcDescription.toLowerCase().includes(q) ||
          p.upcCode.includes(q) ||
          p.subCategoryName.toLowerCase().includes(q) ||
          p.subCategoryCode.toLowerCase().includes(q))
    )
    const factor = sort.dir === "asc" ? 1 : -1
    return filtered.sort((a, b) => a[sort.key].localeCompare(b[sort.key], "es") * factor)
  }, [products, deferredQuery, category, sort])

  // Virtualización: solo se renderizan las filas visibles (+ overscan), así la tabla
  // se mantiene fluida aunque el catálogo crezca a miles de productos.
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  })
  const items = virtualizer.getVirtualItems()
  const paddingTop = items.length ? items[0].start : 0
  const paddingBottom = items.length ? virtualizer.getTotalSize() - items[items.length - 1].end : 0

  const resetScroll = () => scrollRef.current?.scrollTo({ top: 0 })
  const toggleSort = (key: SortKey) => {
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }))
    resetScroll()
  }

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por descripción, UPC o subcategoría…"
            className="pl-8"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              resetScroll()
            }}
            aria-label="Buscar productos"
          />
        </div>
        <CategoryFilter
          categories={categories}
          total={products.length}
          value={category}
          onChange={(v) => {
            setCategory(v)
            resetScroll()
          }}
        />
      </div>

      <div ref={scrollRef} className="max-h-[calc(100svh-17rem)] min-h-64 overflow-auto">
        <table className="w-full caption-bottom text-sm">
          <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur supports-[backdrop-filter]:bg-muted/80">
            <TableRow className="hover:bg-transparent">
              {COLUMNS.map((col) => (
                <TableHead
                  key={col.key}
                  className={cn("h-10", col.className)}
                  aria-sort={sort.key === col.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className={cn(
                      "group inline-flex items-center gap-1.5 text-xs font-medium tracking-wide uppercase transition-colors hover:text-foreground",
                      sort.key === col.key ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {col.label}
                    {sort.key !== col.key ? (
                      <ArrowUpDown className="size-3 opacity-0 transition-opacity group-hover:opacity-60" />
                    ) : sort.dir === "asc" ? (
                      <ArrowUp className="size-3 text-primary" />
                    ) : (
                      <ArrowDown className="size-3 text-primary" />
                    )}
                  </button>
                </TableHead>
              ))}
              <TableHead className="h-10 w-0 text-right text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Acciones
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={COLUMNS.length + 1} className="h-24 text-center text-muted-foreground">
                  No hay productos que coincidan con la búsqueda.
                </TableCell>
              </TableRow>
            ) : (
              <>
                {paddingTop > 0 && (
                  <tr aria-hidden>
                    <td colSpan={COLUMNS.length + 1} style={{ height: paddingTop }} />
                  </tr>
                )}
                {items.map((item) => {
                  const p = rows[item.index]
                  return (
                    <TableRow key={p.id} data-index={item.index} ref={virtualizer.measureElement}>
                      <TableCell className="max-w-72 truncate font-medium">
                        {p.upcDescription || <span className="text-muted-foreground italic">(sin descripción)</span>}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{p.upcCode}</TableCell>
                      <TableCell>
                        <CategoryChip code={p.categoryCode} name={p.categoryName} />
                      </TableCell>
                      <TableCell>
                        <SubCategoryChip
                          code={p.subCategoryCode}
                          name={p.subCategoryName}
                          categoryCode={p.categoryCode}
                        />
                      </TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                        <time dateTime={p.dateAdded} title={formatUtcReadable(p.dateAdded)} className="font-mono">
                          {formatUtc(p.dateAdded)}
                        </time>
                      </TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                        <time dateTime={p.updatedDate} title={formatUtcReadable(p.updatedDate)} className="font-mono">
                          {formatUtc(p.updatedDate)}
                        </time>
                      </TableCell>
                      <TableCell>
                        <RowActions product={p} isAdmin={isAdmin} />
                      </TableCell>
                    </TableRow>
                  )
                })}
                {paddingBottom > 0 && (
                  <tr aria-hidden>
                    <td colSpan={COLUMNS.length + 1} style={{ height: paddingBottom }} />
                  </tr>
                )}
              </>
            )}
          </TableBody>
        </table>
      </div>

      <div className="border-t p-4 text-sm text-muted-foreground">
        {rows.length} de {products.length} productos
      </div>
    </Card>
  )
}

function RowActions({ product, isAdmin }: { product: Product; isAdmin: boolean }) {
  return (
    <div className="flex justify-end gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" asChild>
            <Link href={`/products/${product.id}`} aria-label={`Ver ${product.upcCode}`}>
              <Eye />
            </Link>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Ver detalle</TooltipContent>
      </Tooltip>
      {isAdmin && (
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" asChild>
                <Link href={`/products/${product.id}/edit`} aria-label={`Editar ${product.upcCode}`}>
                  <Pencil />
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Editar</TooltipContent>
          </Tooltip>
          <DeleteProductButton product={product} size="icon-sm" />
        </>
      )}
    </div>
  )
}

/** Filtro de categoría con búsqueda (Popover + Command de shadcn). */
function CategoryFilter({
  categories,
  total,
  value,
  onChange,
}: {
  categories: Array<{ code: string; name: string; count: number }>
  total: number
  value: string | null
  onChange: (code: string | null) => void
}) {
  const [open, setOpen] = useState(false)
  const selected = categories.find((c) => c.code === value)
  const select = (code: string | null) => {
    onChange(code)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label="Filtrar por categoría"
          className="justify-between font-normal sm:w-60"
        >
          <span className="truncate">{selected ? selected.name : "Todas las categorías"}</span>
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-(--radix-popover-trigger-width) min-w-60 p-0">
        <Command>
          <CommandInput placeholder="Buscar categoría…" />
          <CommandList>
            <CommandEmpty>No hay categorías con ese nombre.</CommandEmpty>
            <CommandGroup>
              <CommandItem value="todas las categorías" onSelect={() => select(null)}>
                <Check className={cn("size-4", value ? "opacity-0" : "opacity-100")} />
                Todas las categorías
                <span className="ml-auto text-xs text-muted-foreground">{total}</span>
              </CommandItem>
              {categories.map((c) => (
                <CommandItem key={c.code} value={`${c.name} ${c.code}`} onSelect={() => select(c.code)}>
                  <Check className={cn("size-4", value === c.code ? "opacity-100" : "opacity-0")} />
                  <CategoryDot code={c.code} />
                  {c.name}
                  <span className="text-xs text-muted-foreground">{c.code}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{c.count}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
