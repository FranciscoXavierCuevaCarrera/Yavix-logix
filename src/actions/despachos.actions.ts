"use server";

import { EstadoPedido, EstadoUnidad, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, toActionError } from "@/lib/action-result";
import { registrarAuditoriaSistema } from "@/lib/audit";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

const prepararSchema = z.object({
  pedidoId: z.string().cuid("ID de pedido inválido."),
});

const reservarUnidadSchema = z.object({
  pedidoId: z.string().cuid("ID de pedido inválido."),
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Escanea o ingresa un número de serie o IMEI válido."),
});

const liberarUnidadSchema = z.object({
  pedidoId: z.string().cuid("ID de pedido inválido."),
  unidadId: z.string().cuid("ID de unidad inválido."),
});

const confirmarDespachoSchema = z.object({
  pedidoId: z.string().cuid("ID de pedido inválido."),
  transportista: z
    .string()
    .trim()
    .min(2, "Ingresa el nombre del transportista.")
    .max(100),
  guiaEnvio: z
    .string()
    .trim()
    .min(2, "Ingresa el número de guía de envío.")
    .max(100),
});

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function revalidateDespachosPaths() {
  revalidatePath("/despachos");
  revalidatePath("/pedidos");
  revalidatePath("/inventario");
  revalidatePath("/admin");
  revalidatePath("/admin/auditoria");
}

export async function prepararPedidoDespachoAction(
  input: z.input<typeof prepararSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = prepararSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const pedido = await tx.pedidoVenta.findUnique({
        where: { id: parsed.data.pedidoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          bodegaId: true,
        },
      });

      if (!pedido) {
        throw new Error("El pedido no existe.");
      }

      if (actor.rol === Rol.OPERADOR && pedido.bodegaId !== actor.bodegaId) {
        throw new Error(
          "No tienes autorización para preparar pedidos de otra bodega."
        );
      }

      if (pedido.estado !== EstadoPedido.PENDIENTE_DESPACHO) {
        throw new Error(
          "Solo se pueden preparar pedidos en estado PENDIENTE_DESPACHO."
        );
      }

      const upd = await tx.pedidoVenta.updateMany({
        where: {
          id: pedido.id,
          estado: EstadoPedido.PENDIENTE_DESPACHO,
        },
        data: {
          estado: EstadoPedido.EN_PREPARACION,
          fechaInicioPreparacion: new Date(),
        },
      });

      if (upd.count !== 1) {
        throw new Error(
          "El pedido cambió de estado concurrentemente. Recarga la vista."
        );
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "DESPACHOS",
        accion: "INICIAR_PREPARACION_PEDIDO",
        entidad: "PedidoVenta",
        entidadId: pedido.id,
        detalleJson: { codigo: pedido.codigo },
        tx,
      });

      return { id: pedido.id, codigo: pedido.codigo };
    });

    revalidateDespachosPaths();
    return {
      ok: true,
      data: updated,
      message: `Pedido ${updated.codigo} en preparación (Picking & Packing).`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo iniciar la preparación.");
  }
}

export async function reservarUnidadDespachoAction(
  input: z.input<typeof reservarUnidadSchema>
): Promise<ActionResult<{ id: string; numeroSerie: string; sku: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = reservarUnidadSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Código inválido.",
      };
    }

    const { pedidoId, codigo } = parsed.data;

    const reserved = await prisma.$transaction(async (tx) => {
      const pedido = await tx.pedidoVenta.findUnique({
        where: { id: pedidoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          bodegaId: true,
          detalles: {
            select: {
              productoId: true,
              cantidad: true,
              producto: { select: { sku: true, requiereSerie: true } },
            },
          },
          unidades: {
            where: { estado: EstadoUnidad.RESERVADO },
            select: { id: true, productoId: true },
          },
        },
      });

      if (!pedido) {
        throw new Error("El pedido seleccionado no existe.");
      }

      if (actor.rol === Rol.OPERADOR && pedido.bodegaId !== actor.bodegaId) {
        throw new Error(
          "No tienes autorización para operar pedidos de otra bodega."
        );
      }

      if (pedido.estado !== EstadoPedido.EN_PREPARACION) {
        throw new Error(
          "El pedido debe estar en estado EN_PREPARACION para escanear unidades."
        );
      }

      const unidad = await tx.unidadFisica.findFirst({
        where: {
          OR: [{ numeroSerie: codigo }, { imei1: codigo }, { imei2: codigo }],
        },
        select: {
          id: true,
          numeroSerie: true,
          productoId: true,
          bodegaId: true,
          estado: true,
          pedidoVentaId: true,
          producto: { select: { sku: true } },
        },
      });

      if (!unidad) {
        throw new Error(`No existe ninguna unidad con serie o IMEI ${codigo}.`);
      }

      if (unidad.bodegaId !== pedido.bodegaId) {
        throw new Error(
          `La unidad ${unidad.numeroSerie} pertenece a otra bodega.`
        );
      }

      if (unidad.estado === EstadoUnidad.RESERVADO) {
        if (unidad.pedidoVentaId === pedido.id) {
          throw new Error(
            `La unidad ${unidad.numeroSerie} ya fue escaneada para este pedido.`
          );
        }
        throw new Error(
          `La unidad ${unidad.numeroSerie} ya está reservada en otro pedido.`
        );
      }

      if (unidad.estado !== EstadoUnidad.DISPONIBLE) {
        throw new Error(
          `La unidad ${unidad.numeroSerie} no está DISPONIBLE (estado: ${unidad.estado}).`
        );
      }

      const detalle = pedido.detalles.find(
        (d) => d.productoId === unidad.productoId && d.producto.requiereSerie
      );
      if (!detalle) {
        throw new Error(
          `El SKU ${unidad.producto.sku} no forma parte de los ítems serializados de este pedido.`
        );
      }

      const yaReservadasSku = pedido.unidades.filter(
        (u) => u.productoId === unidad.productoId
      ).length;
      if (yaReservadasSku >= detalle.cantidad) {
        throw new Error(
          `Ya se completó la cantidad requerida para ${unidad.producto.sku} (${detalle.cantidad}).`
        );
      }

      const upd = await tx.unidadFisica.updateMany({
        where: {
          id: unidad.id,
          bodegaId: pedido.bodegaId,
          estado: EstadoUnidad.DISPONIBLE,
        },
        data: {
          estado: EstadoUnidad.RESERVADO,
          pedidoVentaId: pedido.id,
        },
      });

      if (upd.count !== 1) {
        throw new Error(
          `Conflicto de concurrencia: la unidad ${unidad.numeroSerie} fue tomada por otra operación.`
        );
      }

      await tx.historialMovimiento.create({
        data: {
          unidadFisicaId: unidad.id,
          usuarioId: actor.id,
          accion: "RESERVA_PICKING",
          estadoAnterior: EstadoUnidad.DISPONIBLE,
          estadoNuevo: EstadoUnidad.RESERVADO,
          referencia: pedido.codigo,
          notas: `Asignada en empaque de ${pedido.codigo}`,
        },
      });

      return {
        id: unidad.id,
        numeroSerie: unidad.numeroSerie,
        sku: unidad.producto.sku,
      };
    });

    revalidateDespachosPaths();
    return {
      ok: true,
      data: reserved,
      message: `Unidad ${reserved.numeroSerie} (${reserved.sku}) reservada en caja.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo reservar la unidad.");
  }
}

export async function liberarUnidadDespachoAction(
  input: z.input<typeof liberarUnidadSchema>
): Promise<ActionResult<{ id: string; numeroSerie: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = liberarUnidadSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    const { pedidoId, unidadId } = parsed.data;

    const released = await prisma.$transaction(async (tx) => {
      const pedido = await tx.pedidoVenta.findUnique({
        where: { id: pedidoId },
        select: { id: true, codigo: true, estado: true, bodegaId: true },
      });

      if (!pedido) {
        throw new Error("El pedido no existe.");
      }

      if (actor.rol === Rol.OPERADOR && pedido.bodegaId !== actor.bodegaId) {
        throw new Error(
          "No tienes autorización para modificar pedidos de otra bodega."
        );
      }

      if (pedido.estado !== EstadoPedido.EN_PREPARACION) {
        throw new Error(
          "Solo se pueden liberar unidades de pedidos EN_PREPARACION."
        );
      }

      const unidad = await tx.unidadFisica.findUnique({
        where: { id: unidadId },
        select: { id: true, numeroSerie: true },
      });
      if (!unidad) {
        throw new Error("La unidad no existe.");
      }

      const upd = await tx.unidadFisica.updateMany({
        where: {
          id: unidad.id,
          pedidoVentaId: pedido.id,
          estado: EstadoUnidad.RESERVADO,
        },
        data: {
          estado: EstadoUnidad.DISPONIBLE,
          pedidoVentaId: null,
        },
      });

      if (upd.count !== 1) {
        throw new Error("La unidad ya no está reservada para este pedido.");
      }

      await tx.historialMovimiento.create({
        data: {
          unidadFisicaId: unidad.id,
          usuarioId: actor.id,
          accion: "LIBERACION_PICKING",
          estadoAnterior: EstadoUnidad.RESERVADO,
          estadoNuevo: EstadoUnidad.DISPONIBLE,
          referencia: pedido.codigo,
          notas: `Retirada del empaque de ${pedido.codigo}`,
        },
      });

      return { id: unidad.id, numeroSerie: unidad.numeroSerie };
    });

    revalidateDespachosPaths();
    return {
      ok: true,
      data: released,
      message: `Unidad ${released.numeroSerie} devuelta a DISPONIBLE.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo liberar la unidad.");
  }
}

export async function confirmarDespachoAction(
  input: z.input<typeof confirmarDespachoSchema>
): Promise<ActionResult<{ id: string; codigo: string; fechaDespacho: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = confirmarDespachoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Datos inválidos para confirmar el despacho.",
      };
    }

    const { pedidoId, transportista, guiaEnvio } = parsed.data;

    const dispatched = await prisma.$transaction(async (tx) => {
      const pedido = await tx.pedidoVenta.findUnique({
        where: { id: pedidoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          bodegaId: true,
          detalles: {
            select: {
              productoId: true,
              cantidad: true,
              producto: {
                select: {
                  sku: true,
                  requiereSerie: true,
                  mesesGarantiaCliente: true,
                },
              },
            },
          },
          unidades: {
            where: { estado: EstadoUnidad.RESERVADO },
            select: {
              id: true,
              numeroSerie: true,
              productoId: true,
              producto: { select: { mesesGarantiaCliente: true } },
            },
          },
        },
      });

      if (!pedido) {
        throw new Error("El pedido no existe.");
      }

      if (actor.rol === Rol.OPERADOR && pedido.bodegaId !== actor.bodegaId) {
        throw new Error(
          "No tienes autorización para despachar pedidos de otra bodega."
        );
      }

      if (pedido.estado !== EstadoPedido.EN_PREPARACION) {
        throw new Error(
          "El pedido debe estar en estado EN_PREPARACION para confirmar el despacho."
        );
      }

      for (const d of pedido.detalles) {
        if (d.producto.requiereSerie) {
          const reservadasSku = pedido.unidades.filter(
            (u) => u.productoId === d.productoId
          ).length;
          if (reservadasSku !== d.cantidad) {
            throw new Error(
              `Faltan unidades por escanear para ${d.producto.sku}: escaneadas ${reservadasSku} de ${d.cantidad}.`
            );
          }
        }
      }

      const fechaDespacho = new Date();

      // Despachar unidades serializadas reservadas
      for (const u of pedido.unidades) {
        const fechaFinGarantiaCliente = addMonths(
          fechaDespacho,
          u.producto.mesesGarantiaCliente
        );

        const updUnidad = await tx.unidadFisica.updateMany({
          where: {
            id: u.id,
            pedidoVentaId: pedido.id,
            estado: EstadoUnidad.RESERVADO,
          },
          data: {
            estado: EstadoUnidad.DESPACHADO,
            ubicacionId: null,
            fechaDespacho,
            fechaFinGarantiaCliente,
          },
        });

        if (updUnidad.count !== 1) {
          throw new Error(
            `Conflicto de concurrencia al despachar la unidad ${u.numeroSerie}.`
          );
        }

        await tx.historialMovimiento.create({
          data: {
            unidadFisicaId: u.id,
            usuarioId: actor.id,
            accion: "DESPACHO_PEDIDO",
            estadoAnterior: EstadoUnidad.RESERVADO,
            estadoNuevo: EstadoUnidad.DESPACHADO,
            referencia: pedido.codigo,
            notas: `${transportista} · Guía ${guiaEnvio}`,
          },
        });
      }

      // Descontar accesorios reservados
      for (const d of pedido.detalles) {
        if (d.producto.requiereSerie) continue;

        const updStock = await tx.stockAccesorio.updateMany({
          where: {
            productoId: d.productoId,
            bodegaId: pedido.bodegaId,
            cantidadReservada: { gte: d.cantidad },
          },
          data: {
            cantidadReservada: { decrement: d.cantidad },
          },
        });

        if (updStock.count !== 1) {
          throw new Error(
            `Reserva insuficiente en StockAccesorio para ${d.producto.sku}.`
          );
        }

        const stock = await tx.stockAccesorio.findUniqueOrThrow({
          where: {
            productoId_bodegaId: {
              productoId: d.productoId,
              bodegaId: pedido.bodegaId,
            },
          },
          select: { id: true, cantidadDisponible: true },
        });

        await tx.movimientoAccesorio.create({
          data: {
            stockAccesorioId: stock.id,
            usuarioId: actor.id,
            accion: "DESPACHO_PEDIDO",
            cantidad: -d.cantidad,
            saldoResultante: stock.cantidadDisponible,
            referencia: pedido.codigo,
            notas: `${transportista} · Guía ${guiaEnvio}`,
          },
        });
      }

      const updPedido = await tx.pedidoVenta.updateMany({
        where: {
          id: pedido.id,
          estado: EstadoPedido.EN_PREPARACION,
        },
        data: {
          estado: EstadoPedido.DESPACHADO,
          transportista,
          guiaEnvio,
          fechaDespacho,
          despachadoPorId: actor.id,
        },
      });

      if (updPedido.count !== 1) {
        throw new Error(
          "El pedido cambió de estado concurrentemente."
        );
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "DESPACHOS",
        accion: "CONFIRMAR_DESPACHO",
        entidad: "PedidoVenta",
        entidadId: pedido.id,
        detalleJson: {
          codigo: pedido.codigo,
          transportista,
          guiaEnvio,
          seriesDespachadas: pedido.unidades.map((u) => u.numeroSerie),
        },
        tx,
      });

      return {
        id: pedido.id,
        codigo: pedido.codigo,
        fechaDespacho: fechaDespacho.toISOString(),
      };
    });

    revalidateDespachosPaths();
    return {
      ok: true,
      data: dispatched,
      message: `Pedido ${dispatched.codigo} despachado correctamente.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo confirmar el despacho.");
  }
}
