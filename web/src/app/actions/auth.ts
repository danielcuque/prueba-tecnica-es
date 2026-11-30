"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiFetch, SESSION_COOKIE } from "@/lib/api";

export interface LoginState {
  message?: string;
  fieldErrors?: { username?: string; password?: string };
  username?: string;
}

/** Segundos hasta el `exp` del JWT (la cookie expira junto con el token). */
function secondsUntilExpiry(token: string): number | undefined {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    return typeof payload.exp === "number"
      ? Math.max(0, payload.exp - Math.floor(Date.now() / 1000))
      : undefined;
  } catch {
    return undefined;
  }
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const fieldErrors: LoginState["fieldErrors"] = {};
  if (!username) fieldErrors.username = "Ingresa tu usuario";
  if (!password) fieldErrors.password = "Ingresa tu contraseña";
  if (fieldErrors.username || fieldErrors.password) return { fieldErrors, username };

  const result = await apiFetch<{ accessToken: string }>("/auth/login", {
    method: "POST",
    body: { username, password },
    token: null,
  });
  if (!result.ok) return { message: result.error.message, username };

  (await cookies()).set(SESSION_COOKIE, result.data.accessToken, {
    httpOnly: true, // inaccesible desde JavaScript del navegador (mitiga robo por XSS)
    sameSite: "lax", // mitiga CSRF
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    path: "/",
    maxAge: secondsUntilExpiry(result.data.accessToken),
  });
  redirect("/products");
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
