import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "session";

/**
 * Filtro rápido: sin cookie de sesión no se entra a /products.
 * La validez real del token la decide la API (requireUser llama a /auth/me).
 */
export function middleware(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = new URL("/login", request.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/products/:path*"],
};
