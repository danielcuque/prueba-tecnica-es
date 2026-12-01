import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft, Pencil } from "lucide-react"
import { ApiErrorAlert } from "@/components/api-error-alert"
import { DeleteProductButton } from "@/components/delete-product-button"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { UpcBarcode } from "@/components/upc-barcode"
import { apiFetch } from "@/lib/api"
import { formatUtc, formatUtcReadable } from "@/lib/format"
import { requireUser } from "@/lib/session"
import type { Product } from "@/lib/types"

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser()
  const { id } = await params
  const result = await apiFetch<Product>(`/products/${encodeURIComponent(id)}`)

  if (!result.ok) {
    if (result.status === 401) redirect("/session-expired")
    if (result.status === 404 || result.status === 400) notFound()
    return <ApiErrorAlert error={result.error} />
  }

  const p = result.data
  const rows: Array<[string, React.ReactNode]> = [
    ["Código UPC", <span key="upc" className="font-mono">{p.upcCode}</span>],
    ["Descripción", p.upcDescription || <em key="d" className="text-muted-foreground">(sin descripción)</em>],
    ["Categoría", <NameWithCode key="c" name={p.categoryName} code={p.categoryCode} />],
    ["Subcategoría", <NameWithCode key="s" name={p.subCategoryName} code={p.subCategoryCode} />],
    ["Fecha de alta", <AuditValue key="a" date={p.dateAdded} user={p.addedBy} />],
    ["Fecha de modificación", <AuditValue key="m" date={p.updatedDate} user={p.modifiedBy} />],
    ["Id interno", p.id],
    ["Id en el archivo de origen", p.sourceId ?? "—"],
  ]

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <Button variant="ghost" size="sm" className="self-start" asChild>
        <Link href="/products">
          <ArrowLeft />
          Volver al listado
        </Link>
      </Button>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{p.upcDescription || p.upcCode}</CardTitle>
          <CardDescription>Detalle del producto</CardDescription>
          {user.role === "admin" && (
            <CardAction className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/products/${p.id}/edit`}>
                  <Pencil />
                  Editar
                </Link>
              </Button>
              <DeleteProductButton product={p} redirectTo="/products" />
            </CardAction>
          )}
        </CardHeader>
        <Separator />
        <CardContent className="flex flex-col-reverse gap-6 md:flex-row md:items-start md:justify-between">
          <dl className="grid flex-1 gap-x-6 gap-y-4 sm:grid-cols-[max-content_1fr]">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-sm">{value}</dd>
              </div>
            ))}
          </dl>
          <figure className="flex w-full shrink-0 flex-col items-center gap-2 self-center rounded-lg border bg-background px-5 pt-4 pb-3 md:w-[260px] md:self-start">
            <UpcBarcode value={p.upcCode} className="w-full max-w-[220px] text-foreground" height={64} />
            <figcaption className="text-xs text-muted-foreground">UPC-A</figcaption>
          </figure>
        </CardContent>
      </Card>
    </div>
  )
}

function AuditValue({ date, user }: { date: string; user: string }) {
  return (
    <span>
      <time dateTime={date} title={formatUtcReadable(date)} className="font-mono text-xs">
        {formatUtc(date)}
      </time>
      <span className="text-muted-foreground"> · {user}</span>
    </span>
  )
}

function NameWithCode({ name, code }: { name: string; code: string }) {
  return (
    <span>
      {name} <span className="font-mono text-xs text-muted-foreground">{code}</span>
    </span>
  )
}
