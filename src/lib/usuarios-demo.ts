// MOCK: usuarios de prueba para la demo. Se reemplazan por el backend.
// El repositorio es público: la contraseña es de demostración, no una real.

import type { Rol } from "@/lib/permissions";

export type UsuarioDemo = {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
  bodegaId: string | null;
  activo: boolean;
  contrasenaDemo: string;
};

const CONTRASENA_DEMO = "demo-1234";

export const USUARIOS_DEMO: readonly UsuarioDemo[] = [
  { id: "usr-001", nombre: "Gerente Demo", correo: "gerente@demo.local", rol: "GERENTE", bodegaId: null, activo: true, contrasenaDemo: CONTRASENA_DEMO },
  { id: "usr-002", nombre: "Admin Demo", correo: "admin@demo.local", rol: "ADMIN", bodegaId: null, activo: true, contrasenaDemo: CONTRASENA_DEMO },
  { id: "usr-003", nombre: "Compras Demo", correo: "compras@demo.local", rol: "COMPRAS", bodegaId: null, activo: true, contrasenaDemo: CONTRASENA_DEMO },
  { id: "usr-004", nombre: "Operador Demo", correo: "operador@demo.local", rol: "OPERADOR", bodegaId: "bod-001", activo: true, contrasenaDemo: CONTRASENA_DEMO },
  { id: "usr-005", nombre: "Postventa Demo", correo: "postventa@demo.local", rol: "POSTVENTA", bodegaId: null, activo: true, contrasenaDemo: CONTRASENA_DEMO },
];

// Devuelve el usuario si el correo y la contraseña coinciden y está activo; si no, null.
export function verificarCredenciales(
  correo: string,
  contrasena: string,
): UsuarioDemo | null {
  const correoNormalizado = correo.trim().toLowerCase();
  const usuario = USUARIOS_DEMO.find(
    (u) => u.correo === correoNormalizado && u.contrasenaDemo === contrasena,
  );

  if (!usuario || !usuario.activo) {
    return null;
  }

  return usuario;
}