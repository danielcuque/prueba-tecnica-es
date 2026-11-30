import Link from "next/link"
import { redirect } from "next/navigation"
import { Plus } from "lucide-react"
import { ApiErrorAlert } from "@/components/api-error-alert"
import { ForbiddenToast } from "@/components/forbidden-toast"
import { ProductsTable } from "@/components/products-table"
import { Button } from "@/components/ui/button"
import { apiFetch } from "@/lib/api"
import { requireUser } from "@/lib/session"
import type { Product } from "@/lib/types"

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ forbidden?: string; category?: string; q?: string }>
}) {
  const user = await requireUser()
  const { forbidden, category, q } = await searchParams
  const result = await apiFetch<Product[]>("/products")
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
