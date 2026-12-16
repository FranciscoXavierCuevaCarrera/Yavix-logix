// Permisos por rol de Yavix-Logix.
// Fuente: matriz RBAC de docs/SECURITY_AND_PRIVACY.md.
// Esto sirve para la interfaz; la validación real se hace siempre en el servidor.

export const ROLES = [
  "GERENTE",
  "ADMIN",
  "COMPRAS",
  "OPERADOR",
  "POSTVENTA",
] as const;

export type Rol = (typeof ROLES)[number];

// Valida un valor que viene de fuera (sesión, backend) antes de usarlo como Rol.
export function esRol(valor: string): valor is Rol {
  return (ROLES as readonly string[]).includes(valor);
}

export const MODULOS = [
  "catalogo",
  "inventario",
  "compras",
  "recepcion",
  "traslados",
  "pedidos",
  "despachos",
  "rma",
  "reportes",
  "admin",
] as const;

export type Modulo = (typeof MODULOS)[number];

// Qué roles pueden ver cada módulo
const ROLES_POR_MODULO: Record<Modulo, readonly Rol[]> = {
  catalogo: ["GERENTE", "ADMIN", "COMPRAS", "OPERADOR", "POSTVENTA"],
  inventario: ["GERENTE", "ADMIN", "COMPRAS", "OPERADOR", "POSTVENTA"],
  compras: ["ADMIN", "COMPRAS"],
  recepcion: ["ADMIN", "OPERADOR"],
  traslados: ["ADMIN", "OPERADOR"],
  pedidos: ["GERENTE", "ADMIN", "COMPRAS"],
  despachos: ["ADMIN", "OPERADOR"],
  rma: ["ADMIN", "POSTVENTA"],
  reportes: ["GERENTE"],
  admin: ["ADMIN"],
};

// Roles que sí pueden ver costos. Cualquier otro rol (o uno desconocido) no los ve.
const ROLES_CON_COSTOS: readonly Rol[] = ["GERENTE", "ADMIN", "COMPRAS"];

// Acciones puntuales dentro de un módulo (más finas que ver o no ver el módulo)
export type Accion =
  | "proveedores_gestionar"
  | "productos_editar"
  | "unidad_dar_baja";

const ROLES_POR_ACCION: Record<Accion, readonly Rol[]> = {
  proveedores_gestionar: ["ADMIN", "COMPRAS"],
  productos_editar: ["ADMIN", "COMPRAS"],
  unidad_dar_baja: ["GERENTE", "ADMIN"],
};

export function puedeVerModulo(rol: Rol, modulo: Modulo): boolean {
  return ROLES_POR_MODULO[modulo].includes(rol);
}

export function modulosPermitidos(rol: Rol): Modulo[] {
  return MODULOS.filter((modulo) => puedeVerModulo(rol, modulo));
}

export function puedeVerCostos(rol: Rol): boolean {
  return ROLES_CON_COSTOS.includes(rol);
}

export function puedeHacer(rol: Rol, accion: Accion): boolean {
  return ROLES_POR_ACCION[accion].includes(rol);
}