import Link from "next/link"
import { redirect } from "next/navigation"
import { ClipboardX, Clock, FolderTree, Package, Plus } from "lucide-react"
import { ApiErrorAlert } from "@/components/api-error-alert"
import { CategoryDot } from "@/components/category-chip"
import { ForbiddenToast } from "@/components/forbidden-toast"
import { ProductsTable } from "@/components/products-table"
import { Button } from "@/components/ui/button"
import { apiFetch } from "@/lib/api"
import { formatUtc, formatUtcReadable } from "@/lib/format"
import { requireUser } from "@/lib/session"
import type { Product } from "@/lib/types"

interface ImportLogSummary {
  summary: { rejected: number }
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ forbidden?: string; category?: string; q?: string }>
}) {
  const user = await requireUser()
  const { forbidden, category, q } = await searchParams
  const [result, importLog] = await Promise.all([
    apiFetch<Product[]>("/products"),
    apiFetch<ImportLogSummary>("/import/rows"),
  ])
  if (!result.ok && result.status === 401) redirect("/session-expired")

  const isAdmin = user.role === "admin"

  return (
    <div className="flex flex-col gap-6">
      {forbidden && <ForbiddenToast />}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Productos</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? "Consulta, registra, edita y elimina productos del catálogo."
              : "Consulta los productos del catálogo."}
          </p>
        </div>
        {isAdmin && (
          <Button asChild>
            <Link href="/products/new">
              <Plus />
              Nuevo producto
            </Link>
          </Button>
        )}
      </div>
      {result.ok && (
        <CatalogSummary products={result.data} rejected={importLog.ok ? importLog.data.summary.rejected : null} />
      )}
      {result.ok ? (
        <ProductsTable
          // Remonta la tabla si cambian los filtros de la URL (navegación desde Categorías).
          key={`${category ?? ""}|${q ?? ""}`}
          products={result.data}
          isAdmin={isAdmin}
          initialCategory={category?.toUpperCase()}
          initialQuery={q}
        />
      ) : (
        <ApiErrorAlert error={result.error} />
      )}
    </div>
  )
}

function SummaryCard({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border bg-card p-4">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </span>
      {children}
    </div>
  )
}

/** Resumen del catálogo sobre el listado. */
function CatalogSummary({ products, rejected }: { products: Product[]; rejected: number | null }) {
  const categories = [...new Set(products.map((p) => p.categoryCode))].sort()
  const latest = products.reduce<Product | null>(
    (acc, p) => (!acc || p.updatedDate > acc.updatedDate ? p : acc),
    null
  )

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <SummaryCard icon={Package} label="Productos">
        <span className="text-2xl font-semibold tabular-nums">{products.length}</span>
      </SummaryCard>

      <SummaryCard icon={FolderTree} label="Categorías">
        <span className="flex items-center gap-2">
          <span className="text-2xl font-semibold tabular-nums">{categories.length}</span>
          <span className="flex items-center gap-1">
            {categories.map((code) => (
              <CategoryDot key={code} code={code} />
            ))}
          </span>
        </span>
      </SummaryCard>

      <SummaryCard icon={Clock} label="Última modificación">
        {latest ? (
          <>
            <time
              dateTime={latest.updatedDate}
              title={formatUtcReadable(latest.updatedDate)}
              className="truncate font-mono text-sm font-medium"
            >
              {formatUtc(latest.updatedDate)}
            </time>
            <span className="truncate text-xs text-muted-foreground">por {latest.modifiedBy}</span>
          </>
        ) : (
          <span className="text-sm text-muted-foreground">—</span>
        )}
      </SummaryCard>

      {rejected !== null && (
        <SummaryCard icon={ClipboardX} label="Filas rechazadas en la carga">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold tabular-nums">{rejected}</span>
            <Link
              href="/import-log"
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Ver bitácora
            </Link>
          </span>
        </SummaryCard>
      )}
    </div>
  )
}
