// Permisos por rol de Yavix-Logix.
// Fuente: matriz RBAC de docs/SECURITY_AND_PRIVACY.md.
// Esto sirve para la interfaz y middleware; la validación autoritativa se hace en BD vía requireAuth/requirePageAuth.

export const ROLES = [
  "GERENTE",
  "ADMIN",
  "COMPRAS",
  "OPERADOR",
  "POSTVENTA",
] as const;

export type Rol = (typeof ROLES)[number];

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
  "auditoria",
] as const;

export type Modulo = (typeof MODULOS)[number];

const ROLES_POR_MODULO: Record<Modulo, readonly Rol[]> = {
  catalogo: ["GERENTE", "ADMIN", "COMPRAS", "OPERADOR", "POSTVENTA"],
  inventario: ["GERENTE", "ADMIN", "COMPRAS", "OPERADOR", "POSTVENTA"],
  compras: ["GERENTE", "ADMIN", "COMPRAS"],
  recepcion: ["ADMIN", "OPERADOR"],
  traslados: ["GERENTE", "ADMIN", "OPERADOR"],
  pedidos: ["GERENTE", "ADMIN", "COMPRAS"],
  despachos: ["ADMIN", "OPERADOR"],
  rma: ["GERENTE", "ADMIN", "POSTVENTA"],
  reportes: ["GERENTE"],
  admin: ["ADMIN"],
  auditoria: ["GERENTE", "ADMIN"],
};

const ROLES_CON_COSTOS: readonly Rol[] = ["GERENTE", "ADMIN", "COMPRAS"];

export type Accion =
  | "proveedores_gestionar"
  | "productos_editar"
  | "compras_gestionar"
  | "traslados_gestionar"
  | "rma_gestionar"
  | "unidad_dar_baja";

const ROLES_POR_ACCION: Record<Accion, readonly Rol[]> = {
  proveedores_gestionar: ["ADMIN", "COMPRAS"],
  productos_editar: ["ADMIN", "COMPRAS"],
  compras_gestionar: ["ADMIN", "COMPRAS"],
  traslados_gestionar: ["ADMIN", "OPERADOR"],
  rma_gestionar: ["ADMIN", "POSTVENTA"],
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
