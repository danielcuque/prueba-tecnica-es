"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { deleteProductAction } from "@/app/actions/products"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Product } from "@/lib/types"

export function DeleteProductButton({
  product,
  redirectTo,
  size = "sm",
}: {
  product: Pick<Product, "id" | "upcCode" | "upcDescription">
  /** Si se indica, navega ahí tras eliminar (ej. desde el detalle). */
  redirectTo?: string
  size?: "sm" | "icon-sm" | "default"
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const onConfirm = () =>
    startTransition(async () => {
      const result = await deleteProductAction(product.id)
      if (!result.ok) {
        toast.error(result.message, {
          description: result.requestId ? `Código de referencia: ${result.requestId}` : undefined,
        })
        return
      }
      toast.success(`Producto ${product.upcCode} eliminado`)
      if (redirectTo) router.push(redirectTo)
      else router.refresh()
    })

  return (
    <AlertDialog>
      {size === "icon-sm" ? (
        // Botón de solo ícono en la tabla: tooltip igual que "Ver" y "Editar".
        <Tooltip>
          <TooltipTrigger asChild>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="hover:bg-destructive/10 hover:text-destructive"
                aria-label={`Eliminar ${product.upcCode}`}
              >
                <Trash2 />
              </Button>
            </AlertDialogTrigger>
          </TooltipTrigger>
          <TooltipContent>Eliminar</TooltipContent>
        </Tooltip>
      ) : (
        <AlertDialogTrigger asChild>
          <Button variant="destructive" size={size} aria-label={`Eliminar ${product.upcCode}`}>
            <Trash2 />
            Eliminar
          </Button>
        </AlertDialogTrigger>
      )}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar este producto?</AlertDialogTitle>
          <AlertDialogDescription>
            Se eliminará <strong>{product.upcDescription || "(sin descripción)"}</strong> (UPC{" "}
            <span className="font-mono">{product.upcCode}</span>). Esta acción no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {pending && <Loader2 className="animate-spin" />}
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
