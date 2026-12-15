"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NOMBRE_COOKIE_ROL, NOMBRE_COOKIE_USUARIO } from "@/lib/session";
import { verificarCredenciales } from "@/lib/usuarios-demo";
import { esquemaLogin, type DatosLogin } from "./schema";

type ResultadoLogin = { error: string };

const MENSAJE_ERROR = "Correo o contraseña incorrectos";
const OCHO_HORAS_EN_SEGUNDOS = 60 * 60 * 8;

// Sesión simulada para la demo: guarda el rol en una cookie HttpOnly.
// No es seguridad real; la validación real la hace el backend.
export async function iniciarSesion(
  datos: DatosLogin,
): Promise<ResultadoLogin> {
  const validacion = esquemaLogin.safeParse(datos);

  if (!validacion.success) {
    return { error: MENSAJE_ERROR };
  }

  const usuario = verificarCredenciales(
    validacion.data.correo,
    validacion.data.contrasena,
  );

  // Mismo mensaje en todos los casos: no dice cuál campo falló.
  if (usuario === null) {
    return { error: MENSAJE_ERROR };
  }

  const almacen = await cookies();
  const opcionesCookie = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OCHO_HORAS_EN_SEGUNDOS,
  };

  almacen.set(NOMBRE_COOKIE_ROL, usuario.rol, opcionesCookie);
  almacen.set(NOMBRE_COOKIE_USUARIO, usuario.id, opcionesCookie);

  redirect("/catalogo");
}

// Cierra la sesión: borra las cookies de sesión y vuelve al login.
export async function cerrarSesion(): Promise<void> {
  const almacen = await cookies();
  almacen.delete(NOMBRE_COOKIE_ROL);
  almacen.delete(NOMBRE_COOKIE_USUARIO);
  redirect("/login");
}