"use client"

import { useActionState } from "react"
import { AlertCircle, Loader2 } from "lucide-react"
import { cn } from "cn"

import { loginAction, type LoginState } from "@/app/actions/auth"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function LoginForm({
  className,
  sessionExpired,
  ...props
}: React.ComponentProps<"div"> & { sessionExpired?: boolean }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    loginAction,
    {}
  )

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader>
          <CardTitle>Iniciar sesión</CardTitle>
          <CardDescription>
            Ingresa tu usuario y contraseña para administrar el catálogo
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} noValidate>
            <FieldGroup>
              {(state.message || (sessionExpired && !state.fieldErrors)) && (
                <Alert variant="destructive">
                  <AlertCircle />
                  <AlertDescription>
                    {state.message ??
                      "Tu sesión expiró. Vuelve a iniciar sesión."}
                  </AlertDescription>
                </Alert>
              )}
              <Field data-invalid={!!state.fieldErrors?.username}>
                <FieldLabel htmlFor="username">Usuario</FieldLabel>
                <Input
                  id="username"
                  name="username"
                  type="email"
                  autoComplete="username"
                  placeholder="usuario@prueba.local"
                  defaultValue={state.username}
                  aria-invalid={!!state.fieldErrors?.username}
                  required
                />
                <FieldError>{state.fieldErrors?.username}</FieldError>
              </Field>
              <Field data-invalid={!!state.fieldErrors?.password}>
                <FieldLabel htmlFor="password">Contraseña</FieldLabel>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  aria-invalid={!!state.fieldErrors?.password}
                  required
                />
                <FieldError>{state.fieldErrors?.password}</FieldError>
              </Field>
              <Field>
                <Button type="submit" disabled={pending}>
                  {pending && <Loader2 className="animate-spin" />}
                  Ingresar
                </Button>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
