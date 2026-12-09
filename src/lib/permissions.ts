import type { Rol } from '@prisma/client';
export const permissions = {
 stock: ['GERENTE','ADMIN','COMPRAS','OPERADOR','POSTVENTA'], costs: ['GERENTE','ADMIN','COMPRAS'],
 products: ['ADMIN','COMPRAS'], purchases: ['ADMIN','COMPRAS'], reception: ['ADMIN','OPERADOR'],
 transfers: ['ADMIN','OPERADOR'], orders: ['GERENTE','ADMIN','COMPRAS'], dispatch: ['ADMIN','OPERADOR'],
 rma: ['ADMIN','POSTVENTA'], writeOff: ['ADMIN','GERENTE'], reports: ['GERENTE'], admin: ['ADMIN']
} satisfies Record<string, Rol[]>;
export type Permission = keyof typeof permissions;
export function can(role: Rol, action: Permission): boolean { return (permissions[action] as Rol[]).includes(role); }
