import { type Prisma, Rol } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const AUDIT_PAGE_SIZE = 15;

export interface AuditLogRow {
  id: string;
  createdAt: string;
  modulo: string;
  accion: string;
  entidad: string | null;
  entidadId: string | null;
  detalleJson: string | null;
  rol: Rol;
  usuario: {
    id: string;
    nombre: string;
    email: string;
  };
}

export interface AuditLogQueryFilters {
  modulo?: string;
  accion?: string;
  usuarioId?: string;
  page?: number;
}

export interface AuditLogQueryResult {
  rows: AuditLogRow[];
  total: number;
  page: number;
  totalPages: number;
  usuarios: Array<{ id: string; nombre: string; email: string }>;
}

export async function queryAuditLogs(
  filters: AuditLogQueryFilters
): Promise<AuditLogQueryResult> {
  const modulo = filters.modulo?.trim() || undefined;
  const accion = filters.accion?.trim() || undefined;
  const usuarioId = filters.usuarioId?.trim() || undefined;
  const requestedPage = Math.max(1, filters.page ?? 1);

  const where: Prisma.LogAuditoriaSistemaWhereInput = {};
  if (modulo && modulo !== "ALL") {
    where.modulo = modulo;
  }
  if (accion) {
    where.accion = { contains: accion, mode: "insensitive" };
  }
  if (usuarioId && usuarioId !== "ALL") {
    where.usuarioId = usuarioId;
  }

  const [total, usuarios] = await Promise.all([
    prisma.logAuditoriaSistema.count({ where }),
    prisma.usuario.findMany({
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, email: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE));
  const safePage = Math.min(requestedPage, totalPages);

  const rawRows = await prisma.logAuditoriaSistema.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (safePage - 1) * AUDIT_PAGE_SIZE,
    take: AUDIT_PAGE_SIZE,
    select: {
      id: true,
      createdAt: true,
      modulo: true,
      accion: true,
      entidad: true,
      entidadId: true,
      detalleJson: true,
      rol: true,
      usuario: {
        select: {
          id: true,
          nombre: true,
          email: true,
        },
      },
    },
  });

  const rows: AuditLogRow[] = rawRows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    modulo: row.modulo,
    accion: row.accion,
    entidad: row.entidad,
    entidadId: row.entidadId,
    detalleJson:
      row.detalleJson === null ? null : JSON.stringify(row.detalleJson),
    rol: row.rol,
    usuario: row.usuario,
  }));

  return {
    rows,
    total,
    page: safePage,
    totalPages,
    usuarios,
  };
}
