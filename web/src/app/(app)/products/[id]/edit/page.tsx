import { notFound, redirect } from "next/navigation"
import { ApiErrorAlert } from "@/components/api-error-alert"
import { ProductForm } from "@/components/product-form"
import { apiFetch } from "@/lib/api"
import { requireAdmin } from "@/lib/session"
import type { Category, Product, SubCategory } from "@/lib/types"

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params

  const [product, categories] = await Promise.all([
    apiFetch<Product>(`/products/${encodeURIComponent(id)}`),
    apiFetch<Category[]>("/categories"),
  ])
  if (!product.ok) {
    if (product.status === 401) redirect("/session-expired")
    if (product.status === 404 || product.status === 400) notFound()
    return <ApiErrorAlert error={product.error} />
  }
  if (!categories.ok) return <ApiErrorAlert error={categories.error} />

  const subCategories = await apiFetch<SubCategory[]>(
    `/categories/${encodeURIComponent(product.data.categoryCode)}/subcategories`
  )

  return (
    <div className="mx-auto max-w-3xl">
      <ProductForm
        product={product.data}
        categories={categories.data}
        initialSubCategories={subCategories.ok ? subCategories.data : []}
      />
    </div>
  )
}
