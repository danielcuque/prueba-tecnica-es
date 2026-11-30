import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/api";

/**
 * Los Server Components no pueden borrar cookies: cuando la API rechaza el token
 * (expirado o inválido) se redirige aquí para descartarlo y volver al login.
 */
export async function GET(request: NextRequest) {
  (await cookies()).delete(SESSION_COOKIE);
  return NextResponse.redirect(new URL("/login?expired=1", request.url));
}
