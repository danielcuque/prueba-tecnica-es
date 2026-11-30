import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { apiFetch, getSessionToken } from "./api";
import type { SessionUser } from "./types";

/**
 * Usuario de la sesión, validado por la API (GET /auth/me) en cada request.
 * `cache` evita repetir la llamada dentro del mismo render.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!(await getSessionToken())) return null;
  const result = await apiFetch<SessionUser>("/auth/me");
  return result.ok ? result.data : null;
});

/** Exige sesión; si el token falta, expiró o es inválido, la descarta y vuelve al login. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/session-expired");
  return user;
}

/** Exige rol admin para pantallas de escritura (la API también lo valida: 403). */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/products?forbidden=1");
  return user;
}
