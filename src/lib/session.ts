import { cookies } from "next/headers";
import { esRol, type Rol } from "@/lib/permissions";

// Nombre de la cookie donde se guarda el rol (sesión simulada).
export const NOMBRE_COOKIE_ROL = "rol_sesion";

// Lee la cookie en el servidor y devuelve el rol, o null si no hay sesión válida.
export async function obtenerRolActual(): Promise<Rol | null> {
  const almacen = await cookies();
  const valor = almacen.get(NOMBRE_COOKIE_ROL)?.value;

  if (!valor || !esRol(valor)) {
    return null;
  }

  return valor;
}