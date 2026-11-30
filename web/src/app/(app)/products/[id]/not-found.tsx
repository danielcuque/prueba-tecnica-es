import Link from "next/link"
import { PackageX } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <PackageX className="size-10 text-muted-foreground" />
      <h1 className="text-xl font-semibold">El producto no existe</h1>
      <p className="text-sm text-muted-foreground">
        Es posible que haya sido eliminado o que el enlace sea incorrecto.
      </p>
      <Button asChild>
        <Link href="/products">Volver al listado</Link>
      </Button>
    </div>
  )
}
