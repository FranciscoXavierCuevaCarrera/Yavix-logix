import { Prisma, TipoMovimiento } from "@prisma/client";
import { prisma } from "../db";

export async function obtenerHistorialPorSerial(serial: string) {
  const unidad = await prisma.unidadFisica.findUnique({
    where: { serial },
    include: {
      producto: true,
      bodega: true,
      ubicacion: true,
      proveedor: true,
      historial: {
        include: { usuario: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!unidad) {
    throw new Error(`No existe ninguna unidad con serial ${serial}`);
  }

  return unidad;
}

export async function obtenerHistorialPorImei(imei: string) {
  const unidad = await prisma.unidadFisica.findUnique({
    where: { imei },
    include: {
      producto: true,
      bodega: true,
      ubicacion: true,
      proveedor: true,
      historial: {
        include: { usuario: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!unidad) {
    throw new Error(`No existe ninguna unidad con IMEI ${imei}`);
  }

  return unidad;
}

export interface FiltrosMovimientos {
  productoId?: string;
  usuarioId?: string;
  tipo?: TipoMovimiento;
  bodegaId?: string;
  limit?: number;
}

export async function listarMovimientos(filtros: FiltrosMovimientos = {}) {
  const where: Prisma.HistorialMovimientoWhereInput = {};

  if (filtros.productoId) where.productoId = filtros.productoId;
  if (filtros.usuarioId) where.usuarioId = filtros.usuarioId;
  if (filtros.tipo) where.tipo = filtros.tipo;
  if (filtros.bodegaId) {
    where.OR = [
      { bodegaOrigenId: filtros.bodegaId },
      { bodegaDestinoId: filtros.bodegaId },
    ];
  }

  return prisma.historialMovimiento.findMany({
    where,
    include: {
      producto: true,
      unidadFisica: true,
      usuario: true,
    },
    orderBy: { createdAt: "desc" },
    take: filtros.limit ?? 50,
  });
}