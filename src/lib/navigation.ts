import { Rol } from "@prisma/client";

export type NavIconKey =
  | "dashboard"
  | "inventario"
  | "compras"
  | "recepcion"
  | "traslados"
  | "pedidos"
  | "despachos"
  | "postventa"
  | "reportes"
  | "admin"
  | "auditoria";

export interface NavItemConfig {
  href: string;
  label: string;
  description: string;
  icon: NavIconKey;
  roles: readonly Rol[];
}

export const NAV_ITEMS: readonly NavItemConfig[] = [
  {
    href: "/",
    label: "Panel Principal",
    description: "Resumen operativo y accesos por rol",
    icon: "dashboard",
    roles: [Rol.GERENTE, Rol.ADMIN, Rol.COMPRAS, Rol.OPERADOR, Rol.POSTVENTA],
  },
  {
    href: "/inventario",
    label: "Inventario",
    description: "Stock serializado, IMEI y accesorios",
    icon: "inventario",
    roles: [Rol.GERENTE, Rol.ADMIN, Rol.COMPRAS, Rol.OPERADOR, Rol.POSTVENTA],
  },
  {
    href: "/compras",
    label: "Compras",
    description: "Catálogo SKU, proveedores y órdenes",
    icon: "compras",
    roles: [Rol.GERENTE, Rol.ADMIN, Rol.COMPRAS],
  },
  {
    href: "/recepcion",
    label: "Recepción",
    description: "Ingreso físico por escáner de OC",
    icon: "recepcion",
    roles: [Rol.ADMIN, Rol.OPERADOR],
  },
  {
    href: "/traslados",
    label: "Traslados",
    description: "Movimientos entre bodegas",
    icon: "traslados",
    roles: [Rol.GERENTE, Rol.ADMIN, Rol.OPERADOR],
  },
  {
    href: "/pedidos",
    label: "Pedidos",
    description: "Pedidos manuales y reservas",
    icon: "pedidos",
    roles: [Rol.GERENTE, Rol.ADMIN, Rol.COMPRAS],
  },
  {
    href: "/despachos",
    label: "Despachos",
    description: "Picking & packing con escaneo",
    icon: "despachos",
    roles: [Rol.ADMIN, Rol.OPERADOR],
  },
  {
    href: "/postventa",
    label: "Postventa RMA",
    description: "Garantías y retorno a proveedor",
    icon: "postventa",
    roles: [Rol.GERENTE, Rol.ADMIN, Rol.POSTVENTA],
  },
  {
    href: "/reportes",
    label: "Reportes",
    description: "Informes gerenciales .xlsx y .pdf",
    icon: "reportes",
    roles: [Rol.GERENTE],
  },
  {
    href: "/admin",
    label: "Administración",
    description: "Usuarios, bodegas, auditoría y LOPDP",
    icon: "admin",
    roles: [Rol.ADMIN],
  },
  {
    href: "/admin/auditoria",
    label: "Auditoría",
    description: "Visor de registros de LogAuditoriaSistema",
    icon: "auditoria",
    roles: [Rol.GERENTE],
  },
];

export function getAuthorizedNavItems(rol: Rol): NavItemConfig[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(rol));
}
