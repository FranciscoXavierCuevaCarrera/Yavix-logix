"use server";

import { EstadoPedido, EstadoUnidad, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, toActionError } from "@/lib/action-result";
import { registrarAuditoriaSistema } from "@/lib/audit";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

const optionalNullableTextSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (!val ? null : val));

const pedidoLineaSchema = z.object({
  productoId: z.string().cuid("Selecciona un producto válido."),
  cantidad: z.coerce
    .number()
    .int("La cantidad debe ser un número entero.")
    .positive("La cantidad debe ser mayor que cero."),
});

const createPedidoSchema = z
  .object({
    clienteNombre: z
      .string()
      .trim()
      .min(2, "Ingresa el nombre completo del cliente.")
      .max(150),
    clienteDocumento: z
      .string()
      .trim()
      .min(5, "Ingresa la cédula o RUC del cliente.")
      .max(20),
    clienteTelefono: optionalNullableTextSchema,
    clienteDireccion: z
      .string()
      .trim()
      .min(4, "Ingresa la dirección de entrega.")
      .max(250),
    bodegaId: z.string().cuid("Selecciona una bodega válida."),
    lineas: z
      .array(pedidoLineaSchema)
      .min(1, "Agrega al menos un producto al pedido."),
  })
  .superRefine((data, ctx) => {
    const vistos = new Set<string>();
    data.lineas.forEach((l, idx) => {
      if (vistos.has(l.productoId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lineas", idx, "productoId"],
          message:
            "No repitas el mismo producto; ajusta la cantidad en una sola línea.",
        });
      }
      vistos.add(l.productoId);
    });
  });

const cancelarPedidoSchema = z.object({
  pedidoId: z.string().cuid("ID de pedido inválido."),
  motivo: optionalNullableTextSchema,
});

function revalidatePedidosPaths() {
  revalidatePath("/pedidos");
  revalidatePath("/despachos");
  revalidatePath("/inventario");
  revalidatePath("/admin");
  revalidatePath("/admin/auditoria");
}

export async function createPedidoVentaAction(
  input: z.input<typeof createPedidoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.COMPRAS]);
    const parsed = createPedidoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Datos del pedido inválidos.",
      };
    }

    const {
      clienteNombre,
      clienteDocumento,
      clienteTelefono,
      clienteDireccion,
      bodegaId,
      lineas,
    } = parsed.data;

    const productoIds = lineas.map((l) => l.productoId);

    const created = await prisma.$transaction(async (tx) => {
      const [bodega, productos] = await Promise.all([
        tx.bodega.findUnique({
          where: { id: bodegaId },
          select: { id: true, codigo: true, activa: true },
        }),
        tx.producto.findMany({
          where: { id: { in: productoIds }, activo: true },
          select: {
            id: true,
            sku: true,
            requiereSerie: true,
            precioVenta: true,
          },
        }),
      ]);

      if (!bodega || !bodega.activa) {
        throw new Error("La bodega seleccionada no existe o está inactiva.");
      }

      if (productos.length !== productoIds.length) {
        throw new Error(
          "Uno o más productos seleccionados no existen o están inactivos."
        );
      }

      const prodMap = new Map(productos.map((p) => [p.id, p]));

      const year = new Date().getFullYear();
      const prefix = `PED-${year}-`;
      const ultimoPedido = await tx.pedidoVenta.findFirst({
        where: { codigo: { startsWith: prefix } },
        orderBy: { codigo: "desc" },
        select: { codigo: true },
      });
      const lastNumber = ultimoPedido
        ? Number.parseInt(ultimoPedido.codigo.slice(prefix.length), 10) || 0
        : 0;
      const codigo = `${prefix}${String(lastNumber + 1).padStart(4, "0")}`;

      // Validación de saldo vendible (serializados y reserva atómica de accesorios)
      for (const linea of lineas) {
        const prod = prodMap.get(linea.productoId)!;
        if (prod.requiereSerie) {
          const [disponibles, detallesActivos, yaReservadas] = await Promise.all([
            tx.unidadFisica.count({
              where: {
                productoId: prod.id,
                bodegaId,
                estado: EstadoUnidad.DISPONIBLE,
              },
            }),
            tx.detallePedido.aggregate({
              where: {
                productoId: prod.id,
                pedidoVenta: {
                  bodegaId,
                  estado: {
                    in: [
                      EstadoPedido.PENDIENTE_DESPACHO,
                      EstadoPedido.EN_PREPARACION,
                    ],
                  },
                },
              },
              _sum: { cantidad: true },
            }),
            tx.unidadFisica.count({
              where: {
                productoId: prod.id,
                bodegaId,
                estado: EstadoUnidad.RESERVADO,
                pedidoVenta: {
                  bodegaId,
                  estado: {
                    in: [
                      EstadoPedido.PENDIENTE_DESPACHO,
                      EstadoPedido.EN_PREPARACION,
                    ],
                  },
                },
              },
            }),
          ]);

          const comprometidasPendientes = Math.max(
            0,
            (detallesActivos._sum.cantidad ?? 0) - yaReservadas
          );
          const saldoVendible = disponibles - comprometidasPendientes;

          if (saldoVendible < linea.cantidad) {
            throw new Error(
              `Stock vendible insuficiente para ${prod.sku} en ${bodega.codigo}: disponibles sin compromiso ${Math.max(0, saldoVendible)}, solicitadas ${linea.cantidad}.`
            );
          }
        } else {
          const upd = await tx.stockAccesorio.updateMany({
            where: {
              productoId: prod.id,
              bodegaId,
              cantidadDisponible: { gte: linea.cantidad },
            },
            data: {
              cantidadDisponible: { decrement: linea.cantidad },
              cantidadReservada: { increment: linea.cantidad },
            },
          });

          if (upd.count !== 1) {
            throw new Error(
              `Stock disponible insuficiente para accesorio ${prod.sku} en ${bodega.codigo}.`
            );
          }

          const stock = await tx.stockAccesorio.findUniqueOrThrow({
            where: {
              productoId_bodegaId: { productoId: prod.id, bodegaId },
            },
            select: { id: true, cantidadDisponible: true },
          });

          await tx.movimientoAccesorio.create({
            data: {
              stockAccesorioId: stock.id,
              usuarioId: actor.id,
              accion: "RESERVA_PEDIDO",
              cantidad: -linea.cantidad,
              saldoResultante: stock.cantidadDisponible,
              referencia: codigo,
              notas: `Reserva automática al crear pedido ${codigo}`,
            },
          });
        }
      }

      const pedido = await tx.pedidoVenta.create({
        data: {
          codigo,
          clienteNombre,
          clienteDocumento,
          clienteTelefono,
          clienteDireccion,
          bodegaId,
          creadoPorId: actor.id,
          estado: EstadoPedido.PENDIENTE_DESPACHO,
          detalles: {
            create: lineas.map((l) => {
              const prod = prodMap.get(l.productoId)!;
              return {
                productoId: l.productoId,
                cantidad: l.cantidad,
                precioUnitario: prod.precioVenta,
              };
            }),
          },
        },
        select: { id: true, codigo: true },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "PEDIDOS",
        accion: "CREAR_PEDIDO_VENTA",
        entidad: "PedidoVenta",
        entidadId: pedido.id,
        detalleJson: {
          codigo: pedido.codigo,
          bodegaCodigo: bodega.codigo,
          totalLineas: lineas.length,
        },
        tx,
      });

      return pedido;
    });

    revalidatePedidosPaths();
    return {
      ok: true,
      data: created,
      message: `Pedido ${created.codigo} registrado en estado PENDIENTE_DESPACHO.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo crear el pedido de venta.");
  }
}

export async function cancelarPedidoVentaAction(
  input: z.input<typeof cancelarPedidoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.COMPRAS]);
    const parsed = cancelarPedidoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    const { pedidoId, motivo } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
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
            select: { id: true, numeroSerie: true },
          },
        },
      });

      if (!pedido) {
        throw new Error("El pedido no existe.");
      }

      if (
        pedido.estado !== EstadoPedido.PENDIENTE_DESPACHO &&
        pedido.estado !== EstadoPedido.EN_PREPARACION
      ) {
        throw new Error(
          "Solo se pueden cancelar pedidos en estado PENDIENTE_DESPACHO o EN_PREPARACION."
        );
      }

      // Liberar unidades serializadas ya escaneadas en picking
      for (const u of pedido.unidades) {
        const updUnidad = await tx.unidadFisica.updateMany({
          where: {
            id: u.id,
            pedidoVentaId: pedido.id,
            estado: EstadoUnidad.RESERVADO,
          },
          data: {
            estado: EstadoUnidad.DISPONIBLE,
            pedidoVentaId: null,
          },
        });

        if (updUnidad.count !== 1) {
          throw new Error(
            `Conflicto al liberar la unidad ${u.numeroSerie} del pedido.`
          );
        }

        await tx.historialMovimiento.create({
          data: {
            unidadFisicaId: u.id,
            usuarioId: actor.id,
            accion: "LIBERACION_CANCELACION",
            estadoAnterior: EstadoUnidad.RESERVADO,
            estadoNuevo: EstadoUnidad.DISPONIBLE,
            referencia: pedido.codigo,
            notas: motivo ?? `Cancelación de pedido ${pedido.codigo}`,
          },
        });
      }

      // Liberar accesorios reservados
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
            cantidadDisponible: { increment: d.cantidad },
          },
        });

        if (updStock.count !== 1) {
          throw new Error(
            `No se pudo liberar la reserva de accesorio ${d.producto.sku}.`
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
            accion: "AJUSTE",
            cantidad: d.cantidad,
            saldoResultante: stock.cantidadDisponible,
            referencia: pedido.codigo,
            notas: motivo ?? `Liberación de reserva por cancelación de ${pedido.codigo}`,
          },
        });
      }

      const updPedido = await tx.pedidoVenta.updateMany({
        where: {
          id: pedido.id,
          estado: {
            in: [
              EstadoPedido.PENDIENTE_DESPACHO,
              EstadoPedido.EN_PREPARACION,
            ],
          },
        },
        data: {
          estado: EstadoPedido.CANCELADO,
        },
      });

      if (updPedido.count !== 1) {
        throw new Error(
          "El pedido cambió de estado concurrentemente. Recarga la página."
        );
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "PEDIDOS",
        accion: "CANCELAR_PEDIDO_VENTA",
        entidad: "PedidoVenta",
        entidadId: pedido.id,
        detalleJson: {
          codigo: pedido.codigo,
          estadoAnterior: pedido.estado,
          motivo: motivo ?? null,
        },
        tx,
      });

      return { id: pedido.id, codigo: pedido.codigo };
    });

    revalidatePedidosPaths();
    return {
      ok: true,
      data: updated,
      message: `Pedido ${updated.codigo} cancelado y stock liberado.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo cancelar el pedido.");
  }
}
