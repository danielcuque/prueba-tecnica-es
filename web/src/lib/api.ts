import "server-only";

import { cookies } from "next/headers";
import type { ApiErrorBody } from "./types";

/**
 * Cliente de la API NestJS. Solo se ejecuta en el servidor de Next.js (patrón BFF):
 *  - el JWT vive en una cookie httpOnly que el JavaScript del navegador no puede leer;
 *  - API_URL no es NEXT_PUBLIC_*, así que tampoco llega al bundle del cliente.
 */
export const SESSION_COOKIE = "session";

const API_URL = process.env.API_URL ?? "http://localhost:3000";

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: ApiErrorBody };

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function apiFetch<T>(
  path: string,
  init: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<ApiResult<T>> {
  const token = init.token === undefined ? await getSessionToken() : init.token;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: init.method ?? "GET",
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    return {
      ok: false,
      status: 503,
      error: { statusCode: 503, message: "No se pudo conectar con el servidor. Intenta de nuevo en unos momentos." },
    };
  }

  if (response.status === 204) return { ok: true, status: 204, data: undefined as T };

  const payload = await response.json().catch(() => null);
  if (response.ok) return { ok: true, status: response.status, data: payload as T };

  return {
    ok: false,
    status: response.status,
    error: (payload as ApiErrorBody | null) ?? {
      statusCode: response.status,
      message: `Error ${response.status} del servidor`,
    },
  };
}
