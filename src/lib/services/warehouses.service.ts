import { prisma } from "../db";
import {
  crearBodegaSchema,
  crearUbicacionSchema,
  type CrearBodegaInput,
  type CrearUbicacionInput,
} from "../validators/inventory";

export async function listarBodegas(soloActivas = true) {
  return prisma.bodega.findMany({
    where: soloActivas ? { activa: true } : undefined,
    include: {
      ubicaciones: {
        where: soloActivas ? { activa: true } : undefined,
        orderBy: { codigo: "asc" },
      },
      _count: {
        select: { unidades: true, stocks: true },
      },
    },
    orderBy: { nombre: "asc" },
  });
}

export async function obtenerBodegaPorId(id: string) {
  const bodega = await prisma.bodega.findUnique({
    where: { id },
    include: {
      ubicaciones: { orderBy: { codigo: "asc" } },
    },
  });

  if (!bodega) {
    throw new Error(`No se encontro la bodega con id ${id}`);
  }

  return bodega;
}

export async function crearBodega(input: CrearBodegaInput) {
  const data = crearBodegaSchema.parse(input);
  return prisma.bodega.create({
    data: {
      codigo: data.codigo.toUpperCase(),
      nombre: data.nombre,
      direccion: data.direccion,
    },
  });
}

export async function desactivarBodega(id: string) {
  return prisma.bodega.update({
    where: { id },
    data: { activa: false },
  });
}

export async function crearUbicacion(input: CrearUbicacionInput) {
  const data = crearUbicacionSchema.parse(input);
  return prisma.ubicacion.create({
    data: {
      bodegaId: data.bodegaId,
      codigo: data.codigo.toUpperCase(),
      descripcion: data.descripcion,
    },
  });
}

export async function listarUbicacionesPorBodega(bodegaId: string) {
  return prisma.ubicacion.findMany({
    where: { bodegaId, activa: true },
    orderBy: { codigo: "asc" },
  });
}