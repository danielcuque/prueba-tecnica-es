"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Search,
} from "lucide-react"
import { DeleteProductButton } from "@/components/delete-product-button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatUtc } from "@/lib/format"
import type { Product } from "@/lib/types"

type SortKey = keyof Pick<
  Product,
  "upcDescription" | "upcCode" | "categoryCode" | "subCategoryCode" | "dateAdded" | "updatedDate"
>

const COLUMNS: Array<{ key: SortKey; label: string; className?: string }> = [
  { key: "upcDescription", label: "UpcDescription" },
  { key: "upcCode", label: "UpcCode" },
  { key: "categoryCode", label: "Categoría" },
  { key: "subCategoryCode", label: "SubCategoría" },
  { key: "dateAdded", label: "Fecha de alta", className: "hidden lg:table-cell" },
  { key: "updatedDate", label: "Fecha de modificación", className: "hidden md:table-cell" },
]

const PAGE_SIZE = 15
const ALL = "__all__"

export function ProductsTable({ products, isAdmin }: { products: Product[]; isAdmin: boolean }) {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState(ALL)
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "updatedDate",
    dir: "desc",
  })
  const [page, setPage] = useState(0)

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.categoryCode))].sort(),
    [products]
  )

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = products.filter(
      (p) =>
        (category === ALL || p.categoryCode === category) &&
        (!q ||
          p.upcDescription.toLowerCase().includes(q) ||
          p.upcCode.includes(q) ||
          p.subCategoryCode.toLowerCase().includes(q))
    )
    const factor = sort.dir === "asc" ? 1 : -1
    return filtered.sort((a, b) => a[sort.key].localeCompare(b[sort.key], "es") * factor)
  }, [products, query, category, sort])

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pageCount - 1)
  const visible = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  const toggleSort = (key: SortKey) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }))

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
              setPage(0)
            }}
            aria-label="Buscar productos"
          />
        </div>
        <Select
          value={category}
          onValueChange={(v) => {
            setCategory(v)
            setPage(0)
          }}
        >
          <SelectTrigger className="sm:w-48" aria-label="Filtrar por categoría">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas las categorías</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            {COLUMNS.map((col) => (
              <TableHead key={col.key} className={col.className}>
                <button
                  type="button"
                  onClick={() => toggleSort(col.key)}
                  className="inline-flex items-center gap-1 hover:text-foreground"
                >
                  {col.label}
                  {sort.key !== col.key ? (
                    <ArrowUpDown className="size-3.5 opacity-40" />
                  ) : sort.dir === "asc" ? (
                    <ArrowUp className="size-3.5" />
                  ) : (
                    <ArrowDown className="size-3.5" />
                  )}
                </button>
              </TableHead>
            ))}
            <TableHead className="w-0 text-right">Acciones</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COLUMNS.length + 1} className="h-24 text-center text-muted-foreground">
                No hay productos que coincidan con la búsqueda.
              </TableCell>
            </TableRow>
          ) : (
            visible.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="max-w-72 truncate font-medium">
                  {p.upcDescription || <span className="text-muted-foreground italic">(sin descripción)</span>}
                </TableCell>
                <TableCell className="font-mono text-xs">{p.upcCode}</TableCell>
                <TableCell>
                  <Badge variant="outline">{p.categoryCode}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{p.subCategoryCode}</Badge>
                </TableCell>
                <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                  {formatUtc(p.dateAdded)}
                </TableCell>
                <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                  {formatUtc(p.updatedDate)}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon-sm" asChild>
                          <Link href={`/products/${p.id}`} aria-label={`Ver ${p.upcCode}`}>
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
                              <Link href={`/products/${p.id}/edit`} aria-label={`Editar ${p.upcCode}`}>
                                <Pencil />
                              </Link>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Editar</TooltipContent>
                        </Tooltip>
                        <DeleteProductButton product={p} size="icon-sm" />
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between gap-4 border-t p-4 text-sm text-muted-foreground">
        <span>
          {rows.length} de {products.length} productos
        </span>
        <div className="flex items-center gap-2">
          <span>
            Página {current + 1} de {pageCount}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setPage(current - 1)}
            disabled={current === 0}
            aria-label="Página anterior"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => setPage(current + 1)}
            disabled={current >= pageCount - 1}
            aria-label="Página siguiente"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </Card>
  )
}
