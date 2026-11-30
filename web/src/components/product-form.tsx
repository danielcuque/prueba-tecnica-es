"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Info, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  createProductAction,
  getSubCategoriesAction,
  updateProductAction,
} from "@/app/actions/products"
import { ApiErrorAlert } from "@/components/api-error-alert"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatUtc } from "@/lib/format"
import { productSchema, type ProductInput } from "@/lib/product-schema"
import type { Category, FieldErrors, Product, SubCategory } from "@/lib/types"

interface Props {
  categories: Category[]
  /** Subcategorías de la categoría del producto (al editar). */
  initialSubCategories?: SubCategory[]
  product?: Product
}

export function ProductForm({ categories, initialSubCategories = [], product }: Props) {
  const router = useRouter()
  const [values, setValues] = useState<ProductInput>({
    upcCode: product?.upcCode ?? "",
    upcDescription: product?.upcDescription ?? "",
    categoryCode: product?.categoryCode ?? "",
    subCategoryCode: product?.subCategoryCode ?? "",
  })
  const [subCategories, setSubCategories] = useState<SubCategory[]>(initialSubCategories)
  const [loadingSubs, setLoadingSubs] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<{ message: string; requestId?: string } | null>(null)
  const [saving, startSaving] = useTransition()

  const set = (field: keyof ProductInput, value: string) => {
    setValues((v) => ({ ...v, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  /** HU-E3: al cambiar la categoría se recargan sus subcategorías y se limpia la selección. */
  const onCategoryChange = async (categoryCode: string) => {
    setValues((v) => ({ ...v, categoryCode, subCategoryCode: "" }))
    setErrors((e) => ({ ...e, categoryCode: undefined, subCategoryCode: undefined }))
    setSubCategories([])
    setLoadingSubs(true)
    const result = await getSubCategoriesAction(categoryCode)
    setLoadingSubs(false)
    if (result.ok) setSubCategories(result.data)
    else toast.error(result.message)
  }

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    setFormError(null)

    // Validación inmediata en el Front; la API valida de nuevo (400/409).
    const parsed = productSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(parsed.error.flatten().fieldErrors)
      return
    }

    startSaving(async () => {
      const result = product
        ? await updateProductAction(product.id, parsed.data)
        : await createProductAction(parsed.data)

      if (!result.ok) {
        if (result.fieldErrors && Object.keys(result.fieldErrors).length) {
          setErrors(result.fieldErrors)
        } else {
          setFormError({ message: result.message, requestId: result.requestId })
        }
        return
      }
      toast.success(
        product
          ? `Producto ${result.data.upcCode} actualizado`
          : `Producto ${result.data.upcCode} registrado`
      )
      router.push("/products")
    })
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardHeader>
          <CardTitle>{product ? "Editar producto" : "Nuevo producto"}</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            {formError && <ApiErrorAlert error={formError} />}

            <Field data-invalid={!!errors.upcCode}>
              <FieldLabel htmlFor="upcCode">UpcCode *</FieldLabel>
              <Input
                id="upcCode"
                inputMode="numeric"
                maxLength={12}
                placeholder="012345678905"
                className="font-mono"
                value={values.upcCode}
                onChange={(e) => set("upcCode", e.target.value.replace(/\D/g, ""))}
                aria-invalid={!!errors.upcCode}
              />
              <FieldDescription>12 dígitos (UPC-A). Puede empezar con 0.</FieldDescription>
              <FieldError>{errors.upcCode?.[0]}</FieldError>
            </Field>

            <Field data-invalid={!!errors.upcDescription}>
              <FieldLabel htmlFor="upcDescription">UpcDescription</FieldLabel>
              <Input
                id="upcDescription"
                maxLength={255}
                placeholder="Leche Entera 1L"
                value={values.upcDescription}
                onChange={(e) => set("upcDescription", e.target.value)}
                aria-invalid={!!errors.upcDescription}
              />
              <FieldError>{errors.upcDescription?.[0]}</FieldError>
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={!!errors.categoryCode}>
                <FieldLabel htmlFor="categoryCode">Categoría *</FieldLabel>
                <Select value={values.categoryCode} onValueChange={onCategoryChange}>
                  <SelectTrigger id="categoryCode" className="w-full" aria-invalid={!!errors.categoryCode}>
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError>{errors.categoryCode?.[0]}</FieldError>
              </Field>

              <Field data-invalid={!!errors.subCategoryCode}>
                <FieldLabel htmlFor="subCategoryCode">SubCategoría *</FieldLabel>
                <Select
                  key={values.categoryCode}
                  value={values.subCategoryCode}
                  onValueChange={(v) => set("subCategoryCode", v)}
                  disabled={!values.categoryCode || loadingSubs}
                >
                  <SelectTrigger
                    id="subCategoryCode"
                    className="w-full"
                    aria-invalid={!!errors.subCategoryCode}
                  >
                    <SelectValue
                      placeholder={
                        loadingSubs
                          ? "Cargando…"
                          : values.categoryCode
                            ? "Selecciona una subcategoría"
                            : "Primero elige una categoría"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {subCategories.map((s) => (
                      <SelectItem key={s.code} value={s.code}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError>{errors.subCategoryCode?.[0]}</FieldError>
              </Field>
            </div>

            <Alert>
              <Info />
              <AlertDescription>
                {product ? (
                  <span>
                    Alta: {formatUtc(product.dateAdded)} por {product.addedBy} · Última modificación:{" "}
                    {formatUtc(product.updatedDate)} por {product.modifiedBy}. Al guardar, la fecha de
                    modificación y el usuario se registran automáticamente.
                  </span>
                ) : (
                  <span>La fecha de alta y el usuario se registran automáticamente al guardar.</span>
                )}
              </AlertDescription>
            </Alert>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button variant="outline" asChild>
            <Link href={product ? `/products/${product.id}` : "/products"}>Cancelar</Link>
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            Guardar
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
