import { redirect } from "next/navigation"
import { ApiErrorAlert } from "@/components/api-error-alert"
import { ProductForm } from "@/components/product-form"
import { apiFetch } from "@/lib/api"
import { requireAdmin } from "@/lib/session"
import type { Category } from "@/lib/types"

export default async function NewProductPage() {
  await requireAdmin()
  const categories = await apiFetch<Category[]>("/categories")
  if (!categories.ok && categories.status === 401) redirect("/session-expired")

  return (
    <div className="mx-auto max-w-3xl">
      {categories.ok ? (
        <ProductForm categories={categories.data} />
      ) : (
        <ApiErrorAlert error={categories.error} />
      )}
    </div>
  )
}
