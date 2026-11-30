import Link from "next/link"
import { ScanBarcode } from "lucide-react"
import { UserMenu } from "@/components/user-menu"
import { requireUser } from "@/lib/session"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireUser()

  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 md:px-6">
          <Link href="/products" className="flex items-center gap-2 font-semibold">
            <div className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ScanBarcode className="size-4" />
            </div>
            Catálogo UPC
          </Link>
          <div className="ml-auto flex items-center">
            <UserMenu username={user.username} role={user.role} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6">{children}</main>
    </div>
  )
}
