"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CirclePlus, History, Loader2, PencilLine } from "lucide-react"
import { toast } from "sonner"
import {
  createProductAction,
  getSubCategoriesAction,
  updateProductAction,
} from "@/app/actions/products"
import { ApiErrorAlert } from "@/components/api-error-alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { UpcBarcode } from "@/components/upc-barcode"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatUtc, formatUtcReadable } from "@/lib/format"
import { hasValidUpcCheckDigit, productSchema, type ProductInput } from "@/lib/product-schema"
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
  const [existingProductId, setExistingProductId] = useState<number | null>(null)
  const [formError, setFormError] = useState<{ message: string; requestId?: string } | null>(null)
  const [saving, startSaving] = useTransition()

  const set = (field: keyof ProductInput, value: string) => {
    setValues((v) => ({ ...v, [field]: value }))
    setErrors((e) => ({ ...e, [field]: undefined }))
    if (field === "upcCode") setExistingProductId(null)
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
        setExistingProductId(result.existingProductId ?? null)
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
          <CardTitle className="text-lg">{product ? "Editar producto" : "Nuevo producto"}</CardTitle>
          <CardDescription>
            Los campos marcados con <span className="text-destructive">*</span> son obligatorios.
          </CardDescription>
          {product && (
            <CardAction>
              <AuditTrailDialog product={product} />
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          <FieldGroup>
            {formError && <ApiErrorAlert error={formError} />}

            <Field data-invalid={!!errors.upcCode}>
              <FieldLabel htmlFor="upcCode">
                Código UPC <Required />
              </FieldLabel>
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
              <FieldDescription>12 dígitos del código de barras (UPC-A). Puede empezar con 0.</FieldDescription>
              <FieldError>
                {errors.upcCode?.[0]}
                {errors.upcCode && existingProductId && (
                  <>
                    {" · "}
                    <Link
                      href={`/products/${existingProductId}`}
                      className="font-medium underline underline-offset-4"
                    >
                      Ver producto existente
                    </Link>
                  </>
                )}
              </FieldError>
              {hasValidUpcCheckDigit(values.upcCode) && (
                <div className="mt-1 flex w-fit! flex-col items-center gap-1 rounded-lg border bg-background px-4 pt-3 pb-2">
                  <UpcBarcode value={values.upcCode} className="w-[200px] text-foreground" height={48} />
                  <span className="text-xs text-muted-foreground">Vista previa del código de barras</span>
                </div>
              )}
            </Field>

            <Field data-invalid={!!errors.upcDescription}>
              <FieldLabel htmlFor="upcDescription">Descripción</FieldLabel>
              <Input
                id="upcDescription"
                maxLength={255}
                placeholder="Ej. Leche Entera 1L"
                value={values.upcDescription}
                onChange={(e) => set("upcDescription", e.target.value)}
                aria-invalid={!!errors.upcDescription}
              />
              <FieldDescription>Nombre del producto tal como aparece en el catálogo.</FieldDescription>
              <FieldError>{errors.upcDescription?.[0]}</FieldError>
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={!!errors.categoryCode}>
                <FieldLabel htmlFor="categoryCode">
                  Categoría <Required />
                </FieldLabel>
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
                <FieldLabel htmlFor="subCategoryCode">
                  Subcategoría <Required />
                </FieldLabel>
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
                <FieldDescription>Solo se muestran las de la categoría elegida.</FieldDescription>
                <FieldError>{errors.subCategoryCode?.[0]}</FieldError>
              </Field>
            </div>

          </FieldGroup>
        </CardContent>
        <CardFooter className="flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {product
              ? "Al guardar se registrarán la fecha actual y tu usuario como última modificación."
              : "La fecha de alta y tu usuario se registran automáticamente al guardar."}
          </p>
          <div className="flex justify-end gap-2">
          <Button variant="outline" asChild>
            <Link href={product ? `/products/${product.id}` : "/products"}>Cancelar</Link>
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            Guardar
          </Button>
          </div>
        </CardFooter>
      </Card>
    </form>
  )
}

function Required() {
  return (
    <span className="text-destructive" aria-hidden>
      *
    </span>
  )
}

/** Auditoría del producto (solo lectura) en un modal: la fija la API, no el formulario. */
function AuditTrailDialog({ product }: { product: Product }) {
  const events = [
    { label: "Fecha de alta", date: product.dateAdded, user: product.addedBy, icon: CirclePlus },
    {
      label: "Fecha de modificación",
      date: product.updatedDate,
      user: product.modifiedBy,
      icon: PencilLine,
    },
  ]
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <History />
          Historial
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Historial del producto</DialogTitle>
          <DialogDescription>
            <span className="font-mono">{product.upcCode}</span>
            {product.upcDescription && <> · {product.upcDescription}</>}
          </DialogDescription>
        </DialogHeader>
        <ol className="relative mt-2 ml-3 border-l pl-6">
          {events.map(({ label, date, user, icon: Icon }) => (
            <li key={label} className="relative pb-6 last:pb-0">
              <span className="absolute top-0 -left-[37px] flex size-6 items-center justify-center rounded-full border bg-background text-muted-foreground">
                <Icon className="size-3.5" />
              </span>
              <p className="text-sm font-medium">{label}</p>
              <p className="mt-0.5 text-sm">
                <time dateTime={date} title={formatUtcReadable(date)} className="font-mono text-xs">
                  {formatUtc(date)}
                </time>
              </p>
              <p className="text-sm text-muted-foreground">por {user}</p>
            </li>
          ))}
        </ol>
        <p className="text-xs text-muted-foreground">
          Fechas en UTC (ISO 8601). El sistema registra estos datos automáticamente; no se pueden editar.
        </p>
      </DialogContent>
    </Dialog>
  )
}
