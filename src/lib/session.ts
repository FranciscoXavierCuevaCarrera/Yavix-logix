import { cookies } from "next/headers";
import { esRol, type Rol } from "@/lib/permissions";
import { USUARIOS_DEMO } from "@/lib/usuarios-demo";

// Nombre de las cookies donde se guarda la sesión simulada.
export const NOMBRE_COOKIE_ROL = "rol_sesion";
export const NOMBRE_COOKIE_USUARIO = "usuario_sesion";

export type SesionActual = {
  usuarioId: string;
  rol: Rol;
  bodegaId: string | null;
};

// Lee las cookies en el servidor y devuelve el rol, o null si no hay sesión válida.
export async function obtenerRolActual(): Promise<Rol | null> {
  const almacen = await cookies();
  const valor = almacen.get(NOMBRE_COOKIE_ROL)?.value;

  if (!valor || !esRol(valor)) {
    return null;
  }

  return valor;
}

// Identifica en el servidor al usuario, su rol y su bodega autorizada.
export async function obtenerSesionActual(): Promise<SesionActual | null> {
  const almacen = await cookies();
  const valorRol = almacen.get(NOMBRE_COOKIE_ROL)?.value;

  if (!valorRol || !esRol(valorRol)) {
    return null;
  }

  const usuarioIdCookie = almacen.get(NOMBRE_COOKIE_USUARIO)?.value;

  if (usuarioIdCookie) {
    const usuario = USUARIOS_DEMO.find(
      (item) => item.id === usuarioIdCookie && item.activo && item.rol === valorRol
    );

    if (usuario) {
      return {
        usuarioId: usuario.id,
        rol: usuario.rol,
        bodegaId: usuario.bodegaId,
      };
    }
  }

  // Compatibilidad con sesiones previas que solo tenían rol_sesion.
  const usuarioPorRol = USUARIOS_DEMO.find(
    (item) => item.activo && item.rol === valorRol
  );

  if (!usuarioPorRol) {
    return null;
  }

  return {
    usuarioId: usuarioPorRol.id,
    rol: usuarioPorRol.rol,
    bodegaId: usuarioPorRol.bodegaId,
  };
}