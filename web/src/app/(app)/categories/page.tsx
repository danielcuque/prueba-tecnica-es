import Link from "next/link"
import { redirect } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { ApiErrorAlert } from "@/components/api-error-alert"
import { CategoryDot } from "@/components/category-chip"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { apiFetch } from "@/lib/api"
import { categoryColor } from "@/lib/category-colors"
import { requireUser } from "@/lib/session"
import type { CategorySummary, SubCategorySummary } from "@/lib/types"

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Consulta de solo lectura de la clasificación (el CRUD de categorías está fuera del alcance). */
export default async function CategoriesPage() {
  await requireUser()

  const categories = await apiFetch<CategorySummary[]>("/categories")
  if (!categories.ok) {
    if (categories.status === 401) redirect("/session-expired")
    return <ApiErrorAlert error={categories.error} />
  }

  const subResults = await Promise.all(
    categories.data.map((c) =>
      apiFetch<SubCategorySummary[]>(`/categories/${encodeURIComponent(c.code)}/subcategories`)
    )
  )
  if (subResults.some((r) => !r.ok && r.status === 401)) redirect("/session-expired")
  const failed = subResults.find((r) => !r.ok)
  if (failed && !failed.ok) return <ApiErrorAlert error={failed.error} />

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Categorías</h1>
        <p className="text-sm text-muted-foreground">
          Clasificación del catálogo. Las categorías se cargan desde el archivo oficial.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {categories.data.map((category, i) => {
          const result = subResults[i]
          const subCategories = result.ok ? result.data : []
          return (
            <Card key={category.code} className={`gap-4 border-t-[3px] ${categoryColor(category.code).accent}`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CategoryDot code={category.code} className="size-2.5" />
                  <Link
                    href={`/products?category=${encodeURIComponent(category.code)}`}
                    className="hover:underline hover:underline-offset-4"
                  >
                    {category.name}
                  </Link>
                  <span className="font-mono text-xs font-normal text-muted-foreground">{category.code}</span>
                </CardTitle>
                <CardDescription>
                  {plural(category.subCategoryCount, "subcategoría", "subcategorías")} ·{" "}
                  {plural(category.productCount, "producto", "productos")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="-mx-2 flex flex-col">
                  {subCategories.map((sub) => (
                    <li key={sub.code}>
                      <Link
                        href={`/products?category=${encodeURIComponent(category.code)}&q=${encodeURIComponent(sub.name)}`}
                        className="group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted"
                      >
                        <span className="truncate">{sub.name}</span>
                        <span className="font-mono text-xs text-muted-foreground">{sub.code}</span>
                        <Badge variant="secondary" className="ml-auto tabular-nums">
                          {sub.productCount}
                        </Badge>
                        <ChevronRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
