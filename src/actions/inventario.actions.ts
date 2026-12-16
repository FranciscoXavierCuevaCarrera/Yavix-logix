"use server";

import { EstadoUnidad, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, toActionError } from "@/lib/action-result";
import { registrarAuditoriaSistema } from "@/lib/audit";
import { requireAuth } from "@/lib/auth-guard";
import { puedeVerCostos } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const buscarTrazabilidadSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Ingresa un número de serie o IMEI para consultar."),
});

const bajaManualSchema = z.object({
  unidadId: z.string().cuid("ID de unidad inválido."),
  motivo: z
    .string()
    .trim()
    .min(5, "El motivo de baja debe tener al menos 5 caracteres.")
    .max(500, "El motivo no puede superar 500 caracteres."),
});

const ajustarStockSchema = z.object({
  stockAccesorioId: z.string().cuid("ID de stock de accesorio inválido."),
  delta: z.coerce
    .number()
    .int("El ajuste debe ser un número entero.")
    .refine((val) => val !== 0, "El ajuste debe ser distinto de cero."),
  motivo: z
    .string()
    .trim()
    .min(5, "El motivo del ajuste debe tener al menos 5 caracteres.")
    .max(500, "El motivo no puede superar 500 caracteres."),
});

export interface TrazabilidadMovimientoItem {
  id: string;
  accion: string;
  estadoAnterior: EstadoUnidad | null;
  estadoNuevo: EstadoUnidad;
  referencia: string | null;
  notas: string | null;
  usuarioNombre: string;
  usuarioRol: Rol;
  createdAt: string;
}

export interface TrazabilidadUnidadResult {
  id: string;
  numeroSerie: string;
  imei1: string | null;
  imei2: string | null;
  estado: EstadoUnidad;
  sku: string;
  productoNombre: string;
  marca: string;
  bodegaCodigo: string;
  bodegaNombre: string;
  ubicacionCodigo: string | null;
  proveedorRazonSocial: string;
  ordenCompraCodigo: string | null;
  pedidoVentaCodigo: string | null;
  costoAdquisicion?: string;
  fechaIngreso: string;
  fechaFinGarantiaProveedor: string | null;
  fechaDespacho: string | null;
  fechaFinGarantiaCliente: string | null;
  historial: TrazabilidadMovimientoItem[];
}

export async function buscarTrazabilidadSerieAction(
  input: z.input<typeof buscarTrazabilidadSchema>
): Promise<ActionResult<TrazabilidadUnidadResult>> {
  try {
    const actor = await requireAuth();
    const parsed = buscarTrazabilidadSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Código de búsqueda inválido.",
      };
    }

    const { codigo } = parsed.data;
    const canViewCosts = puedeVerCostos(actor.rol);

    const unidad = await prisma.unidadFisica.findFirst({
      where: {
        OR: [
          { numeroSerie: codigo },
          { imei1: codigo },
          { imei2: codigo },
        ],
        ...(actor.rol === Rol.OPERADOR && actor.bodegaId
          ? { bodegaId: actor.bodegaId }
          : {}),
      },
      select: {
        id: true,
        numeroSerie: true,
        imei1: true,
        imei2: true,
        estado: true,
        costoAdquisicion: canViewCosts,
        fechaIngreso: true,
        fechaFinGarantiaProveedor: true,
        fechaDespacho: true,
        fechaFinGarantiaCliente: true,
        producto: {
          select: { sku: true, nombre: true, marca: true },
        },
        bodega: {
          select: { codigo: true, nombre: true },
        },
        ubicacion: {
          select: { codigo: true },
        },
        proveedor: {
          select: { razonSocial: true },
        },
        ordenCompra: {
          select: { codigo: true },
        },
        pedidoVenta: {
          select: { codigo: true },
        },
        historial: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            accion: true,
            estadoAnterior: true,
            estadoNuevo: true,
            referencia: true,
            notas: true,
            createdAt: true,
            usuario: {
              select: { nombre: true, rol: true },
            },
          },
        },
      },
    });

    if (!unidad) {
      return {
        ok: false,
        error:
          actor.rol === Rol.OPERADOR
            ? `No se encontró ninguna unidad con código ${codigo} en tu bodega asignada.`
            : `No se encontró ninguna unidad registrada con el código ${codigo}.`,
      };
    }

    return {
      ok: true,
      data: {
        id: unidad.id,
        numeroSerie: unidad.numeroSerie,
        imei1: unidad.imei1,
        imei2: unidad.imei2,
        estado: unidad.estado,
        sku: unidad.producto.sku,
        productoNombre: unidad.producto.nombre,
        marca: unidad.producto.marca,
        bodegaCodigo: unidad.bodega.codigo,
        bodegaNombre: unidad.bodega.nombre,
        ubicacionCodigo: unidad.ubicacion?.codigo ?? null,
        proveedorRazonSocial: unidad.proveedor.razonSocial,
        ordenCompraCodigo: unidad.ordenCompra?.codigo ?? null,
        pedidoVentaCodigo: unidad.pedidoVenta?.codigo ?? null,
        ...(canViewCosts && unidad.costoAdquisicion
          ? { costoAdquisicion: unidad.costoAdquisicion.toFixed(2) }
          : {}),
        fechaIngreso: unidad.fechaIngreso.toISOString(),
        fechaFinGarantiaProveedor:
          unidad.fechaFinGarantiaProveedor?.toISOString() ?? null,
        fechaDespacho: unidad.fechaDespacho?.toISOString() ?? null,
        fechaFinGarantiaCliente:
          unidad.fechaFinGarantiaCliente?.toISOString() ?? null,
        historial: unidad.historial.map((h) => ({
          id: h.id,
          accion: h.accion,
          estadoAnterior: h.estadoAnterior,
          estadoNuevo: h.estadoNuevo,
          referencia: h.referencia,
          notas: h.notas,
          usuarioNombre: h.usuario.nombre,
          usuarioRol: h.usuario.rol,
          createdAt: h.createdAt.toISOString(),
        })),
      },
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo consultar la trazabilidad.");
  }
}

export async function bajaManualUnidadAction(
  input: z.input<typeof bajaManualSchema>
): Promise<ActionResult<{ id: string; numeroSerie: string }>> {
  try {
    const actor = await requireAuth([Rol.GERENTE, Rol.ADMIN]);
    const parsed = bajaManualSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Solicitud de baja inválida.",
      };
    }

    const { unidadId, motivo } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const unidad = await tx.unidadFisica.findUnique({
        where: { id: unidadId },
        select: {
          id: true,
          numeroSerie: true,
          estado: true,
          bodegaId: true,
          producto: { select: { sku: true } },
        },
      });

      if (!unidad) {
        throw new Error("La unidad física no existe.");
      }

      if (unidad.estado !== EstadoUnidad.DISPONIBLE) {
        throw new Error(
          `Solo se pueden dar de baja manual unidades en estado DISPONIBLE (estado actual: ${unidad.estado}).`
        );
      }

      const res = await tx.unidadFisica.updateMany({
        where: {
          id: unidad.id,
          estado: EstadoUnidad.DISPONIBLE,
        },
        data: {
          estado: EstadoUnidad.BAJA,
          ubicacionId: null,
        },
      });

      if (res.count !== 1) {
        throw new Error(
          "La unidad cambió de estado concurrentemente. Recarga el inventario."
        );
      }

      await tx.historialMovimiento.create({
        data: {
          unidadFisicaId: unidad.id,
          usuarioId: actor.id,
          accion: "BAJA_MANUAL",
          estadoAnterior: EstadoUnidad.DISPONIBLE,
          estadoNuevo: EstadoUnidad.BAJA,
          notas: motivo,
        },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "INVENTARIO",
        accion: "BAJA_MANUAL",
        entidad: "UnidadFisica",
        entidadId: unidad.id,
        detalleJson: {
          sku: unidad.producto.sku,
          numeroSerie: unidad.numeroSerie,
          bodegaId: unidad.bodegaId,
          motivo,
        },
        tx,
      });

      return { id: unidad.id, numeroSerie: unidad.numeroSerie };
    });

    revalidatePath("/inventario");
    revalidatePath("/admin");
    revalidatePath("/admin/auditoria");
    return {
      ok: true,
      data: updated,
      message: `Unidad ${updated.numeroSerie} dada de baja manual correctamente.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo registrar la baja manual.");
  }
}

export async function ajustarStockAccesorioAction(
  input: z.input<typeof ajustarStockSchema>
): Promise<ActionResult<{ id: string; saldoResultante: number }>> {
  try {
    const actor = await requireAuth([Rol.GERENTE, Rol.ADMIN]);
    const parsed = ajustarStockSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de ajuste inválidos.",
      };
    }

    const { stockAccesorioId, delta, motivo } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const stock = await tx.stockAccesorio.findUnique({
        where: { id: stockAccesorioId },
        select: {
          id: true,
          cantidadDisponible: true,
          bodega: { select: { codigo: true } },
          producto: { select: { sku: true } },
        },
      });

      if (!stock) {
        throw new Error("El registro de stock de accesorio no existe.");
      }

      const saldoResultante = stock.cantidadDisponible + delta;
      if (saldoResultante < 0) {
        throw new Error(
          `El ajuste dejaría el saldo disponible en ${saldoResultante}. Saldo actual: ${stock.cantidadDisponible}.`
        );
      }

      const res = await tx.stockAccesorio.updateMany({
        where: {
          id: stock.id,
          cantidadDisponible: stock.cantidadDisponible,
        },
        data: {
          cantidadDisponible: saldoResultante,
        },
      });

      if (res.count !== 1) {
        throw new Error(
          "El stock cambió concurrentemente. Recarga el inventario."
        );
      }

      await tx.movimientoAccesorio.create({
        data: {
          stockAccesorioId: stock.id,
          usuarioId: actor.id,
          accion: "AJUSTE",
          cantidad: delta,
          saldoResultante,
          notas: motivo,
        },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "INVENTARIO",
        accion: "AJUSTE_STOCK_ACCESORIO",
        entidad: "StockAccesorio",
        entidadId: stock.id,
        detalleJson: {
          sku: stock.producto.sku,
          bodegaCodigo: stock.bodega.codigo,
          saldoAnterior: stock.cantidadDisponible,
          delta,
          saldoResultante,
          motivo,
        },
        tx,
      });

      return { id: stock.id, saldoResultante };
    });

    revalidatePath("/inventario");
    revalidatePath("/admin");
    revalidatePath("/admin/auditoria");
    return {
      ok: true,
      data: updated,
      message: `Stock ajustado. Nuevo saldo disponible: ${updated.saldoResultante}.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo ajustar el stock del accesorio.");
  }
}
