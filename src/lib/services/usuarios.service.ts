// MOCK: usuarios de prueba para la pantalla Admin. Se reemplaza por el backend.
// Nunca se devuelve la contraseña ni su hash.

import type { Rol } from "@/lib/permissions";
import { USUARIOS_DEMO } from "@/lib/usuarios-demo";

export type UsuarioAdmin = {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
  activo: boolean;
};

export async function obtenerUsuarios(): Promise<UsuarioAdmin[]> {
  return USUARIOS_DEMO.map(({ id, nombre, correo, rol, activo }) => ({
    id,
    nombre,
    correo,
    rol,
    activo,
  }));
}