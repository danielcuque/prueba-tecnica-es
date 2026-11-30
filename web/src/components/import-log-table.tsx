"use client"

import { Fragment, useDeferredValue, useMemo, useState } from "react"
import { ChevronDown, ChevronRight, Search } from "lucide-react"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export type ImportRowStatus = "LOADED" | "REPAIRED" | "DUPLICATE" | "REJECTED"

export interface ImportRow {
  lineNumber: number
  sourceId: string | null
  upcCode: string | null
  status: ImportRowStatus
  reasonCode: string | null
  reason: string | null
  raw: string
}

export interface ImportSummary {
  total: number
  loaded: number
  repaired: number
  duplicate: number
  rejected: number
}

const STATUS: Record<
  ImportRowStatus,
  { label: string; plural: string; key: keyof ImportSummary; badge: string; card: string; dot: string }
> = {
  LOADED: {
    label: "Cargado",
    plural: "Cargados",
    key: "loaded",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300",
    card: "ring-emerald-500/40",
    dot: "bg-emerald-500",
  },
  REPAIRED: {
    label: "Reparado",
    plural: "Reparados",
    key: "repaired",
    badge: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300",
    card: "ring-amber-500/40",
    dot: "bg-amber-500",
  },
  DUPLICATE: {
    label: "Duplicado",
    plural: "Duplicados",
    key: "duplicate",
    badge: "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    card: "ring-slate-400/50",
    dot: "bg-slate-400",
  },
  REJECTED: {
    label: "Rechazado",
    plural: "Rechazados",
    key: "rejected",
    badge: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300",
    card: "ring-red-500/40",
    dot: "bg-red-500",
  },
}

const ORDER: ImportRowStatus[] = ["LOADED", "REPAIRED", "DUPLICATE", "REJECTED"]
const HEAD = "h-10 text-xs font-medium tracking-wide text-muted-foreground uppercase"

export function ImportLogTable({ rows, summary }: { rows: ImportRow[]; summary: ImportSummary }) {
  const [status, setStatus] = useState<ImportRowStatus | null>(null)
  const [query, setQuery] = useState("")
  const deferredQuery = useDeferredValue(query)
  const [expanded, setExpanded] = useState<number | null>(null)

  const visible = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase()
    return rows
      .filter(
        (r) =>
          (!status || r.status === status) &&
          (!q ||
            (r.upcCode ?? "").toLowerCase().includes(q) ||
            (r.reason ?? "").toLowerCase().includes(q) ||
            (r.reasonCode ?? "").toLowerCase().includes(q) ||
            r.raw.toLowerCase().includes(q))
      )
      .sort((a, b) => a.lineNumber - b.lineNumber)
  }, [rows, status, deferredQuery])

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <SummaryCard
          label="Total de registros"
          value={summary.total}
          active={status === null}
          activeClass="ring-primary/40"
          onClick={() => setStatus(null)}
        />
        {ORDER.map((s) => (
          <SummaryCard
            key={s}
            label={STATUS[s].plural}
            value={summary[STATUS[s].key]}
            dot={STATUS[s].dot}
            active={status === s}
            activeClass={STATUS[s].card}
            onClick={() => setStatus(status === s ? null : s)}
          />
        ))}
      </div>

      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por UPC, motivo o contenido de la fila…"
              className="pl-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar en la bitácora"
            />
          </div>
          {status && (
            <Badge variant="outline" className={cn("w-fit", STATUS[status].badge)}>
              Filtrando: {STATUS[status].plural}
            </Badge>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead className={cn(HEAD, "w-0")} />
                <TableHead className={HEAD}>Línea</TableHead>
                <TableHead className={HEAD}>Id (archivo)</TableHead>
                <TableHead className={HEAD}>Código UPC</TableHead>
                <TableHead className={HEAD}>Estado</TableHead>
                <TableHead className={HEAD}>Motivo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No hay registros que coincidan.
                  </TableCell>
                </TableRow>
              ) : (
                visible.map((r) => {
                  const open = expanded === r.lineNumber
                  return (
                    <Fragment key={r.lineNumber}>
                      <TableRow
                        className="cursor-pointer"
                        onClick={() => setExpanded(open ? null : r.lineNumber)}
                        aria-expanded={open}
                      >
                        <TableCell className="w-0 pr-0 text-muted-foreground">
                          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{r.lineNumber}</TableCell>
                        <TableCell className="font-mono text-xs">{r.sourceId ?? "—"}</TableCell>
                        <TableCell className="font-mono text-xs">{r.upcCode ?? "—"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={STATUS[r.status].badge}>
                            {STATUS[r.status].label}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-md whitespace-normal">
                          {r.reason ? (
                            <span className="text-sm">{r.reason}</span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                          {r.reasonCode && (
                            <span className="mt-0.5 block font-mono text-[11px] text-muted-foreground">
                              {r.reasonCode}
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                      {open && (
                        <TableRow className="bg-muted/30 hover:bg-muted/30">
                          <TableCell />
                          <TableCell colSpan={5} className="whitespace-normal">
                            <p className="text-xs text-muted-foreground">Fila original del archivo</p>
                            <code className="mt-1 block font-mono text-xs break-all">{r.raw}</code>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  )
                })
              )}
            </TableBody>
          </table>
        </div>

        <div className="border-t p-4 text-sm text-muted-foreground">
          {visible.length} de {rows.length} registros
        </div>
      </Card>
    </div>
  )
}

function SummaryCard({
  label,
  value,
  dot,
  active,
  activeClass,
  onClick,
}: {
  label: string
  value: number
  dot?: string
  active: boolean
  activeClass: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex flex-col gap-1 rounded-xl border bg-card p-4 text-left transition-shadow hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        active && cn("ring-2", activeClass)
      )}
    >
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        {dot && <span className={cn("size-2 rounded-full", dot)} aria-hidden />}
        {label}
      </span>
      <span className="text-3xl font-semibold tracking-tight tabular-nums">{value}</span>
    </button>
  )
}
