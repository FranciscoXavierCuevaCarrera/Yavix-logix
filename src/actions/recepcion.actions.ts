"use server";

import { EstadoOrdenCompra, EstadoUnidad, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, toActionError } from "@/lib/action-result";
import { registrarAuditoriaSistema } from "@/lib/audit";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

const optionalUpperCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .optional()
  .transform((val) => (!val ? null : val))
  .refine(
    (val) => val === null || (val.length >= 6 && val.length <= 40),
    "El IMEI debe tener entre 6 y 40 caracteres."
  );

const recibirSerialSchema = z
  .object({
    ordenCompraId: z.string().cuid("Orden de compra inválida."),
    detalleOrdenCompraId: z.string().cuid("Línea de orden inválida."),
    numeroSerie: z
      .string()
      .trim()
      .toUpperCase()
      .min(3, "El número de serie debe tener al menos 3 caracteres.")
      .max(100, "El número de serie no puede superar 100 caracteres."),
    imei1: optionalUpperCodeSchema,
    imei2: optionalUpperCodeSchema,
    ubicacionId: z
      .string()
      .trim()
      .optional()
      .transform((val) => (!val ? null : val))
      .refine(
        (val) => val === null || z.string().cuid().safeParse(val).success,
        "Ubicación física inválida."
      ),
  })
  .superRefine((data, ctx) => {
    if (data.imei1 && data.imei2 && data.imei1 === data.imei2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["imei2"],
        message: "IMEI 1 e IMEI 2 no pueden ser idénticos.",
      });
    }
  });

const recibirAccesorioSchema = z.object({
  ordenCompraId: z.string().cuid("Orden de compra inválida."),
  detalleOrdenCompraId: z.string().cuid("Línea de orden inválida."),
  cantidad: z.coerce
    .number()
    .int("La cantidad debe ser un número entero.")
    .positive("La cantidad recibida debe ser mayor que cero."),
});

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function revalidateRecepcionPaths(ordenCompraId: string) {
  revalidatePath("/recepcion");
  revalidatePath("/compras");
  revalidatePath(`/compras/${ordenCompraId}`);
  revalidatePath("/inventario");
  revalidatePath("/admin");
  revalidatePath("/admin/auditoria");
}

export async function recibirUnidadSerializadaAction(
  input: z.input<typeof recibirSerialSchema>
): Promise<
  ActionResult<{
    unidadId: string;
    numeroSerie: string;
    sku: string;
    ordenEstado: EstadoOrdenCompra;
  }>
> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = recibirSerialSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Datos de recepción serializada inválidos.",
      };
    }

    const {
      ordenCompraId,
      detalleOrdenCompraId,
      numeroSerie,
      imei1,
      imei2,
      ubicacionId,
    } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const orden = await tx.ordenCompra.findUnique({
        where: { id: ordenCompraId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          proveedorId: true,
          bodegaDestinoId: true,
          detalles: {
            select: {
              id: true,
              productoId: true,
              cantidadOrdenada: true,
              cantidadRecibida: true,
              costoUnitario: true,
              producto: {
                select: {
                  id: true,
                  sku: true,
                  nombre: true,
                  requiereSerie: true,
                  mesesGarantiaProveedor: true,
                },
              },
            },
          },
        },
      });

      if (!orden) {
        throw new Error("La orden de compra seleccionada no existe.");
      }

      if (actor.rol === Rol.OPERADOR && orden.bodegaDestinoId !== actor.bodegaId) {
        throw new Error(
          "No tienes autorización para recibir órdenes destinadas a otra bodega."
        );
      }

      if (
        orden.estado !== EstadoOrdenCompra.APROBADA &&
        orden.estado !== EstadoOrdenCompra.PARCIAL
      ) {
        throw new Error(
          "Solo se pueden recibir órdenes en estado APROBADA o PARCIAL."
        );
      }

      const detalle = orden.detalles.find((d) => d.id === detalleOrdenCompraId);
      if (!detalle) {
        throw new Error("La línea seleccionada no pertenece a la orden.");
      }

      if (!detalle.producto.requiereSerie) {
        throw new Error(
          `El producto ${detalle.producto.sku} es un accesorio y se recibe por cantidad.`
        );
      }

      if (detalle.cantidadRecibida >= detalle.cantidadOrdenada) {
        throw new Error(
          `La línea del SKU ${detalle.producto.sku} ya fue recibida por completo.`
        );
      }

      let ubicacionCodigo: string | null = null;
      if (ubicacionId) {
        const ubicacion = await tx.ubicacion.findFirst({
          where: { id: ubicacionId, bodegaId: orden.bodegaDestinoId },
          select: { id: true, codigo: true },
        });
        if (!ubicacion) {
          throw new Error(
            "La ubicación seleccionada no pertenece a la bodega destino de la orden."
          );
        }
        ubicacionCodigo = ubicacion.codigo;
      }

      const serieExistente = await tx.unidadFisica.findUnique({
        where: {
          productoId_numeroSerie: {
            productoId: detalle.productoId,
            numeroSerie,
          },
        },
        select: { id: true },
      });

      if (serieExistente) {
        throw new Error(
          `El número de serie ${numeroSerie} ya se encuentra registrado para el SKU ${detalle.producto.sku}.`
        );
      }

      const imeiChecks = [imei1, imei2].filter((v): v is string => Boolean(v));
      if (imeiChecks.length > 0) {
        const imeiDup = await tx.unidadFisica.findFirst({
          where: {
            OR: [
              ...imeiChecks.map((val) => ({ imei1: val })),
              ...imeiChecks.map((val) => ({ imei2: val })),
            ],
          },
          select: { id: true, imei1: true, imei2: true },
        });
        if (imeiDup) {
          throw new Error(
            "Uno de los códigos IMEI ingresados ya está registrado en otra unidad."
          );
        }
      }

      const fechaIngreso = new Date();
      const fechaFinGarantiaProveedor = addMonths(
        fechaIngreso,
        detalle.producto.mesesGarantiaProveedor
      );

      const unidad = await tx.unidadFisica.create({
        data: {
          productoId: detalle.productoId,
          numeroSerie,
          imei1,
          imei2,
          estado: EstadoUnidad.DISPONIBLE,
          costoAdquisicion: detalle.costoUnitario,
          bodegaId: orden.bodegaDestinoId,
          ubicacionId,
          proveedorId: orden.proveedorId,
          ordenCompraId: orden.id,
          fechaIngreso,
          fechaFinGarantiaProveedor,
        },
        select: { id: true, numeroSerie: true },
      });

      await tx.historialMovimiento.create({
        data: {
          unidadFisicaId: unidad.id,
          usuarioId: actor.id,
          accion: "RECEPCION_OC",
          estadoAnterior: null,
          estadoNuevo: EstadoUnidad.DISPONIBLE,
          referencia: orden.codigo,
          notas: ubicacionCodigo
            ? `Ingreso en ubicación ${ubicacionCodigo}`
            : "Ingreso físico por recepción de OC",
        },
      });

      const detalleUpdate = await tx.detalleOrdenCompra.updateMany({
        where: {
          id: detalle.id,
          cantidadRecibida: detalle.cantidadRecibida,
        },
        data: {
          cantidadRecibida: { increment: 1 },
        },
      });

      if (detalleUpdate.count !== 1) {
        throw new Error(
          "Conflicto de concurrencia al actualizar la cantidad recibida. Reintenta el escaneo."
        );
      }

      const detallesActualizados = await tx.detalleOrdenCompra.findMany({
        where: { ordenCompraId: orden.id },
        select: { cantidadOrdenada: true, cantidadRecibida: true },
      });

      const todoRecibido = detallesActualizados.every(
        (d) => d.cantidadRecibida >= d.cantidadOrdenada
      );
      const nuevoEstado = todoRecibido
        ? EstadoOrdenCompra.COMPLETADA
        : EstadoOrdenCompra.PARCIAL;

      await tx.ordenCompra.update({
        where: { id: orden.id },
        data: { estado: nuevoEstado },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "RECEPCION",
        accion: "RECEPCION_OC_SERIAL",
        entidad: "OrdenCompra",
        entidadId: orden.id,
        detalleJson: {
          codigoOrden: orden.codigo,
          sku: detalle.producto.sku,
          unidadId: unidad.id,
          numeroSerie: unidad.numeroSerie,
          imei1,
          imei2,
          bodegaId: orden.bodegaDestinoId,
          ubicacionId,
          nuevoEstadoOrden: nuevoEstado,
        },
        tx,
      });

      return {
        unidadId: unidad.id,
        numeroSerie: unidad.numeroSerie,
        sku: detalle.producto.sku,
        ordenCodigo: orden.codigo,
        ordenEstado: nuevoEstado,
      };
    });

    revalidateRecepcionPaths(ordenCompraId);
    return {
      ok: true,
      data: {
        unidadId: result.unidadId,
        numeroSerie: result.numeroSerie,
        sku: result.sku,
        ordenEstado: result.ordenEstado,
      },
      message:
        result.ordenEstado === EstadoOrdenCompra.COMPLETADA
          ? `Serie ${result.numeroSerie} (${result.sku}) registrada. La orden ${result.ordenCodigo} se completó.`
          : `Serie ${result.numeroSerie} (${result.sku}) registrada como DISPONIBLE.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo registrar la recepción de la unidad.");
  }
}

export async function recibirAccesorioAction(
  input: z.input<typeof recibirAccesorioSchema>
): Promise<
  ActionResult<{
    sku: string;
    cantidad: number;
    saldoResultante: number;
    ordenEstado: EstadoOrdenCompra;
  }>
> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = recibirAccesorioSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Datos de recepción de accesorios inválidos.",
      };
    }

    const { ordenCompraId, detalleOrdenCompraId, cantidad } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const orden = await tx.ordenCompra.findUnique({
        where: { id: ordenCompraId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          bodegaDestinoId: true,
          detalles: {
            select: {
              id: true,
              productoId: true,
              cantidadOrdenada: true,
              cantidadRecibida: true,
              costoUnitario: true,
              producto: {
                select: {
                  id: true,
                  sku: true,
                  nombre: true,
                  requiereSerie: true,
                  costoPromedio: true,
                },
              },
            },
          },
        },
      });

      if (!orden) {
        throw new Error("La orden de compra seleccionada no existe.");
      }

      if (actor.rol === Rol.OPERADOR && orden.bodegaDestinoId !== actor.bodegaId) {
        throw new Error(
          "No tienes autorización para recibir órdenes destinadas a otra bodega."
        );
      }

      if (
        orden.estado !== EstadoOrdenCompra.APROBADA &&
        orden.estado !== EstadoOrdenCompra.PARCIAL
      ) {
        throw new Error(
          "Solo se pueden recibir órdenes en estado APROBADA o PARCIAL."
        );
      }

      const detalle = orden.detalles.find((d) => d.id === detalleOrdenCompraId);
      if (!detalle) {
        throw new Error("La línea seleccionada no pertenece a la orden.");
      }

      if (detalle.producto.requiereSerie) {
        throw new Error(
          `El SKU ${detalle.producto.sku} requiere escaneo de serie individual.`
        );
      }

      const pendiente = detalle.cantidadOrdenada - detalle.cantidadRecibida;
      if (pendiente <= 0) {
        throw new Error(
          `El SKU ${detalle.producto.sku} ya no tiene unidades pendientes.`
        );
      }

      if (cantidad > pendiente) {
        throw new Error(
          `Solo quedan ${pendiente} unidades pendientes para ${detalle.producto.sku}.`
        );
      }

      // Recálculo de costo promedio ponderado según docs/SPEC.md 3.1
      const agregadoStock = await tx.stockAccesorio.aggregate({
        where: { productoId: detalle.productoId },
        _sum: {
          cantidadDisponible: true,
          cantidadReservada: true,
        },
      });

      const stockTotalAnterior =
        (agregadoStock._sum.cantidadDisponible ?? 0) +
        (agregadoStock._sum.cantidadReservada ?? 0);
      const costoAnterior = Number(detalle.producto.costoPromedio);
      const costoUnitario = Number(detalle.costoUnitario);
      const nuevoCostoPromedio =
        stockTotalAnterior + cantidad > 0
          ? (stockTotalAnterior * costoAnterior + cantidad * costoUnitario) /
            (stockTotalAnterior + cantidad)
          : costoUnitario;

      await tx.producto.update({
        where: { id: detalle.productoId },
        data: {
          costoPromedio: nuevoCostoPromedio.toFixed(2),
        },
      });

      const stock = await tx.stockAccesorio.upsert({
        where: {
          productoId_bodegaId: {
            productoId: detalle.productoId,
            bodegaId: orden.bodegaDestinoId,
          },
        },
        update: {
          cantidadDisponible: { increment: cantidad },
        },
        create: {
          productoId: detalle.productoId,
          bodegaId: orden.bodegaDestinoId,
          cantidadDisponible: cantidad,
          cantidadReservada: 0,
        },
        select: {
          id: true,
          cantidadDisponible: true,
        },
      });

      await tx.movimientoAccesorio.create({
        data: {
          stockAccesorioId: stock.id,
          usuarioId: actor.id,
          accion: "RECEPCION_OC",
          cantidad,
          saldoResultante: stock.cantidadDisponible,
          referencia: orden.codigo,
          notas: `Recepción de ${cantidad} unidades de ${detalle.producto.sku}`,
        },
      });

      const detalleUpdate = await tx.detalleOrdenCompra.updateMany({
        where: {
          id: detalle.id,
          cantidadRecibida: detalle.cantidadRecibida,
        },
        data: {
          cantidadRecibida: { increment: cantidad },
        },
      });

      if (detalleUpdate.count !== 1) {
        throw new Error(
          "Conflicto de concurrencia al actualizar la orden. Recarga e intenta nuevamente."
        );
      }

      const detallesActualizados = await tx.detalleOrdenCompra.findMany({
        where: { ordenCompraId: orden.id },
        select: { cantidadOrdenada: true, cantidadRecibida: true },
      });

      const todoRecibido = detallesActualizados.every(
        (d) => d.cantidadRecibida >= d.cantidadOrdenada
      );
      const nuevoEstado = todoRecibido
        ? EstadoOrdenCompra.COMPLETADA
        : EstadoOrdenCompra.PARCIAL;

      await tx.ordenCompra.update({
        where: { id: orden.id },
        data: { estado: nuevoEstado },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "RECEPCION",
        accion: "RECEPCION_OC_ACCESORIO",
        entidad: "OrdenCompra",
        entidadId: orden.id,
        detalleJson: {
          codigoOrden: orden.codigo,
          sku: detalle.producto.sku,
          cantidad,
          saldoResultante: stock.cantidadDisponible,
          bodegaId: orden.bodegaDestinoId,
          nuevoEstadoOrden: nuevoEstado,
        },
        tx,
      });

      return {
        sku: detalle.producto.sku,
        cantidad,
        saldoResultante: stock.cantidadDisponible,
        ordenCodigo: orden.codigo,
        ordenEstado: nuevoEstado,
      };
    });

    revalidateRecepcionPaths(ordenCompraId);
    return {
      ok: true,
      data: {
        sku: result.sku,
        cantidad: result.cantidad,
        saldoResultante: result.saldoResultante,
        ordenEstado: result.ordenEstado,
      },
      message:
        result.ordenEstado === EstadoOrdenCompra.COMPLETADA
          ? `Recibidas ${result.cantidad} uds de ${result.sku}. La orden ${result.ordenCodigo} se completó.`
          : `Recibidas ${result.cantidad} uds de ${result.sku}. Saldo disponible: ${result.saldoResultante}.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo registrar la recepción de accesorios.");
  }
}
