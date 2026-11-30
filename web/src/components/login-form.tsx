"use client"

import { useActionState, useState } from "react"
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react"

import { loginAction, type LoginState } from "@/app/actions/auth"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function LoginForm({ sessionExpired }: { sessionExpired?: boolean }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {})
  const [showPassword, setShowPassword] = useState(false)

  const alert =
    state.message ??
    (sessionExpired && !state.fieldErrors ? "Tu sesión expiró. Vuelve a iniciar sesión." : null)

  return (
    <div>
      <p className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">Acceso</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Inicia sesión</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Usa tu usuario y contraseña para administrar el catálogo.
      </p>

      <form action={formAction} noValidate className="mt-8">
        <FieldGroup className="gap-5">
          {alert && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{alert}</AlertDescription>
            </Alert>
          )}

          <Field data-invalid={!!state.fieldErrors?.username}>
            <FieldLabel htmlFor="username">Correo electrónico</FieldLabel>
            <Input
              id="username"
              name="username"
              type="email"
              autoComplete="username"
              placeholder="nombre@empresa.com"
              defaultValue={state.username}
              aria-invalid={!!state.fieldErrors?.username}
              className="h-11"
              autoFocus
              required
            />
            <FieldError>{state.fieldErrors?.username}</FieldError>
          </Field>

          <Field data-invalid={!!state.fieldErrors?.password}>
            <FieldLabel htmlFor="password">Contraseña</FieldLabel>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                aria-invalid={!!state.fieldErrors?.password}
                className="h-11 pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                aria-pressed={showPassword}
                aria-controls="password"
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <FieldError>{state.fieldErrors?.password}</FieldError>
          </Field>

          <Button type="submit" disabled={pending} className="mt-1 h-11 w-full text-sm">
            {pending && <Loader2 className="animate-spin" />}
            Iniciar sesión
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-8 text-sm text-muted-foreground">
        ¿Problemas para entrar?{" "}
        <span className="font-medium text-primary">Contacta al administrador.</span>
      </p>
    </div>
  )
}
