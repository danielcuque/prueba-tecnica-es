"use client"

import { useRef } from "react"
import { LogOut } from "lucide-react"
import { logoutAction } from "@/app/actions/auth"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Role } from "@/lib/types"

const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrador",
  manager: "Solo lectura",
}

/** "admin@prueba.local" -> "AD" */
function initials(username: string): string {
  const local = username.split("@")[0] ?? username
  return (local.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2) || "?").toUpperCase()
}

export function UserMenu({ username, role }: { username: string; role: Role }) {
  // El formulario vive fuera del menú: así el submit no depende de que el menú siga montado.
  const formRef = useRef<HTMLFormElement>(null)

  return (
    <>
      <form ref={formRef} action={logoutAction} className="hidden" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Menú de usuario"
            className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary ring-offset-background transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            {initials(username)}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="flex flex-col gap-1.5 font-normal">
            <span className="truncate text-sm font-medium text-foreground">{username}</span>
            <Badge variant={role === "admin" ? "default" : "secondary"} className="w-fit">
              {ROLE_LABELS[role]}
              <span className="opacity-70">({role})</span>
            </Badge>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => formRef.current?.requestSubmit()}>
            <LogOut />
            Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
