import { ScanBarcode } from "lucide-react"
import { LoginForm } from "@/components/login-form"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string }>
}) {
  const { expired } = await searchParams

  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      {/* Panel de marca (solo en pantallas grandes) */}
      <aside className="relative hidden overflow-hidden border-r bg-[#eef0f3] lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(to_right,rgb(15_23_42/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(15_23_42/0.05)_1px,transparent_1px)] [background-size:56px_56px]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgb(255_255_255/0.9),transparent_60%)]"
        />

        <div className="relative">
          <p className="text-lg font-medium tracking-tight text-slate-900">Catálogo UPC</p>
          <p className="mt-0.5 text-[11px] font-medium tracking-[0.2em] text-slate-500 uppercase">
            Gestión de productos
          </p>
        </div>

        <div className="relative flex justify-center">
          <div className="flex size-64 items-center justify-center rounded-[3.5rem] bg-primary shadow-[0_30px_80px_-20px_rgb(30_58_110/0.45)] xl:size-72">
            <ScanBarcode className="size-32 text-primary-foreground xl:size-36" strokeWidth={1.5} />
          </div>
        </div>

        <div className="relative max-w-sm">
          <p className="text-3xl leading-tight font-medium tracking-tight text-slate-900">
            Consulta y administra tu catálogo en un solo lugar.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Productos identificados por código UPC, organizados por categoría y subcategoría, con
            registro de quién y cuándo los modificó.
          </p>
        </div>
      </aside>

      {/* Formulario */}
      <main className="flex items-center justify-center bg-background px-6 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ScanBarcode className="size-5" />
            </div>
            <span className="font-medium">Catálogo UPC</span>
          </div>
          <LoginForm sessionExpired={expired === "1"} />
        </div>
      </main>
    </div>
  )
}
