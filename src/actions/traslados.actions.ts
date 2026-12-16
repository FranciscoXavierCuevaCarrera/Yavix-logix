"use server";

import { EstadoTraslado, EstadoUnidad, Rol } from "@prisma/client";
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

const trasladoLineaSchema = z.object({
  productoId: z.string().cuid("Producto inválido."),
  cantidad: z.coerce
    .number()
    .int("La cantidad debe ser un número entero.")
    .positive("La cantidad debe ser mayor que cero."),
});

const createTrasladoSchema = z
  .object({
    bodegaOrigenId: z.string().cuid("Selecciona una bodega de origen válida."),
    bodegaDestinoId: z.string().cuid("Selecciona una bodega de destino válida."),
    observaciones: optionalNullableTextSchema,
    lineas: z
      .array(trasladoLineaSchema)
      .min(1, "Agrega al menos un producto al traslado."),
  })
  .superRefine((data, ctx) => {
    if (data.bodegaOrigenId === data.bodegaDestinoId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bodegaDestinoId"],
        message: "La bodega de origen y destino deben ser diferentes.",
      });
    }
    const vistos = new Set<string>();
    data.lineas.forEach((l, idx) => {
      if (vistos.has(l.productoId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lineas", idx, "productoId"],
          message:
            "No repitas el mismo producto en la orden; ajusta la cantidad en una sola línea.",
        });
      }
      vistos.add(l.productoId);
    });
  });

const validarUnidadSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Ingresa o escanea un código válido."),
  bodegaOrigenId: z.string().cuid("Bodega de origen inválida."),
});

const despacharTrasladoSchema = z
  .object({
    ordenTrasladoId: z.string().cuid("Orden de traslado inválida."),
    series: z.array(z.string().trim().toUpperCase().min(1)).default([]),
  })
  .superRefine((data, ctx) => {
    const unicos = new Set(data.series);
    if (unicos.size !== data.series.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["series"],
        message: "Se detectaron códigos duplicados en el escaneo de salida.",
      });
    }
  });

const recibirTrasladoSchema = z
  .object({
    ordenTrasladoId: z.string().cuid("Orden de traslado inválida."),
    series: z.array(z.string().trim().toUpperCase().min(1)).default([]),
    ubicacionDestinoId: z
      .string()
      .trim()
      .optional()
      .transform((val) => (!val ? null : val))
      .refine(
        (val) => val === null || z.string().cuid().safeParse(val).success,
        "Ubicación destino inválida."
      ),
  })
  .superRefine((data, ctx) => {
    const unicos = new Set(data.series);
    if (unicos.size !== data.series.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["series"],
        message: "Se detectaron códigos duplicados en la recepción.",
      });
    }
  });

const cancelarTrasladoSchema = z.object({
  ordenTrasladoId: z.string().cuid("Orden de traslado inválida."),
});

function revalidateTrasladosPaths() {
  revalidatePath("/traslados");
  revalidatePath("/inventario");
  revalidatePath("/admin");
  revalidatePath("/admin/auditoria");
}

export async function createOrdenTrasladoAction(
  input: z.input<typeof createTrasladoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = createTrasladoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Datos de orden de traslado inválidos.",
      };
    }

    const { bodegaOrigenId, bodegaDestinoId, observaciones, lineas } =
      parsed.data;

    if (actor.rol === Rol.OPERADOR && bodegaOrigenId !== actor.bodegaId) {
      return {
        ok: false,
        error:
          "Como OPERADOR solo puedes crear traslados salientes desde tu bodega asignada.",
      };
    }

    const productoIds = lineas.map((l) => l.productoId);

    const created = await prisma.$transaction(async (tx) => {
      const [origen, destino, productos] = await Promise.all([
        tx.bodega.findUnique({
          where: { id: bodegaOrigenId },
          select: { id: true, codigo: true, activa: true },
        }),
        tx.bodega.findUnique({
          where: { id: bodegaDestinoId },
          select: { id: true, codigo: true, activa: true },
        }),
        tx.producto.findMany({
          where: { id: { in: productoIds }, activo: true },
          select: { id: true, sku: true, requiereSerie: true },
        }),
      ]);

      if (!origen || !origen.activa) {
        throw new Error("La bodega de origen no existe o está inactiva.");
      }

      if (!destino || !destino.activa) {
        throw new Error("La bodega de destino no existe o está inactiva.");
      }

      if (productos.length !== productoIds.length) {
        throw new Error(
          "Uno o más productos seleccionados no existen o están inactivos."
        );
      }

      const prodMap = new Map(productos.map((p) => [p.id, p]));

      // Validar stock disponible en bodega origen
      for (const linea of lineas) {
        const prod = prodMap.get(linea.productoId)!;
        if (prod.requiereSerie) {
          const disponibles = await tx.unidadFisica.count({
            where: {
              productoId: prod.id,
              bodegaId: bodegaOrigenId,
              estado: EstadoUnidad.DISPONIBLE,
            },
          });
          if (disponibles < linea.cantidad) {
            throw new Error(
              `Stock insuficiente para ${prod.sku} en ${origen.codigo}: disponibles ${disponibles}, solicitadas ${linea.cantidad}.`
            );
          }
        } else {
          const stock = await tx.stockAccesorio.findUnique({
            where: {
              productoId_bodegaId: {
                productoId: prod.id,
                bodegaId: bodegaOrigenId,
              },
            },
            select: { cantidadDisponible: true },
          });
          const disponibles = stock?.cantidadDisponible ?? 0;
          if (disponibles < linea.cantidad) {
            throw new Error(
              `Stock insuficiente para accesorio ${prod.sku} en ${origen.codigo}: disponibles ${disponibles}, solicitadas ${linea.cantidad}.`
            );
          }
        }
      }

      const year = new Date().getFullYear();
      const prefix = `TR-${year}-`;
      const ultimo = await tx.ordenTraslado.findFirst({
        where: { codigo: { startsWith: prefix } },
        orderBy: { codigo: "desc" },
        select: { codigo: true },
      });

      const lastNumber = ultimo
        ? Number.parseInt(ultimo.codigo.slice(prefix.length), 10) || 0
        : 0;
      const codigo = `${prefix}${String(lastNumber + 1).padStart(4, "0")}`;

      const orden = await tx.ordenTraslado.create({
        data: {
          codigo,
          bodegaOrigenId,
          bodegaDestinoId,
          creadoPorId: actor.id,
          estado: EstadoTraslado.PENDIENTE,
          observaciones,
          detalles: {
            create: lineas.map((l) => ({
              productoId: l.productoId,
              cantidad: l.cantidad,
              cantidadRecibida: 0,
            })),
          },
        },
        select: { id: true, codigo: true },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "TRASLADOS",
        accion: "CREAR_ORDEN_TRASLADO",
        entidad: "OrdenTraslado",
        entidadId: orden.id,
        detalleJson: {
          codigo: orden.codigo,
          bodegaOrigenCodigo: origen.codigo,
          bodegaDestinoCodigo: destino.codigo,
          totalLineas: lineas.length,
        },
        tx,
      });

      return orden;
    });

    revalidateTrasladosPaths();
    return {
      ok: true,
      data: created,
      message: `Orden de traslado ${created.codigo} creada en estado PENDIENTE.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo crear la orden de traslado.");
  }
}

export async function validarUnidadParaTrasladoAction(
  input: z.input<typeof validarUnidadSchema>
): Promise<
  ActionResult<{
    id: string;
    numeroSerie: string;
    productoId: string;
    sku: string;
    nombreProducto: string;
  }>
> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = validarUnidadSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Código inválido.",
      };
    }

    const { codigo, bodegaOrigenId } = parsed.data;

    if (actor.rol === Rol.OPERADOR && bodegaOrigenId !== actor.bodegaId) {
      return {
        ok: false,
        error: "Solo puedes validar unidades de tu bodega asignada.",
      };
    }

    const unidad = await prisma.unidadFisica.findFirst({
      where: {
        OR: [{ numeroSerie: codigo }, { imei1: codigo }, { imei2: codigo }],
        bodegaId: bodegaOrigenId,
      },
      select: {
        id: true,
        numeroSerie: true,
        productoId: true,
        estado: true,
        producto: { select: { sku: true, nombre: true } },
      },
    });

    if (!unidad) {
      return {
        ok: false,
        error: `No se encontró ninguna unidad con código ${codigo} en la bodega de origen.`,
      };
    }

    if (unidad.estado !== EstadoUnidad.DISPONIBLE) {
      return {
        ok: false,
        error: `La unidad ${unidad.numeroSerie} no está DISPONIBLE (estado actual: ${unidad.estado}).`,
      };
    }

    return {
      ok: true,
      data: {
        id: unidad.id,
        numeroSerie: unidad.numeroSerie,
        productoId: unidad.productoId,
        sku: unidad.producto.sku,
        nombreProducto: unidad.producto.nombre,
      },
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo validar la unidad.");
  }
}

export async function despacharOrdenTrasladoAction(
  input: z.input<typeof despacharTrasladoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = despacharTrasladoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Datos inválidos para despachar el traslado.",
      };
    }

    const { ordenTrasladoId, series } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const orden = await tx.ordenTraslado.findUnique({
        where: { id: ordenTrasladoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          bodegaOrigenId: true,
          bodegaDestinoId: true,
          bodegaOrigen: { select: { codigo: true } },
          bodegaDestino: { select: { codigo: true } },
          detalles: {
            select: {
              id: true,
              productoId: true,
              cantidad: true,
              producto: {
                select: {
                  id: true,
                  sku: true,
                  nombre: true,
                  requiereSerie: true,
                },
              },
            },
          },
        },
      });

      if (!orden) {
        throw new Error("La orden de traslado no existe.");
      }

      if (actor.rol === Rol.OPERADOR && orden.bodegaOrigenId !== actor.bodegaId) {
        throw new Error(
          "Solo el operador de la bodega de origen o un ADMIN puede despachar este traslado."
        );
      }

      if (orden.estado !== EstadoTraslado.PENDIENTE) {
        throw new Error(
          "Solo se pueden despachar traslados en estado PENDIENTE."
        );
      }

      const lineasSerializadas = orden.detalles.filter(
        (d) => d.producto.requiereSerie
      );
      const lineasAccesorios = orden.detalles.filter(
        (d) => !d.producto.requiereSerie
      );

      const totalSerialesRequeridos = lineasSerializadas.reduce(
        (sum, d) => sum + d.cantidad,
        0
      );

      if (totalSerialesRequeridos > 0) {
        if (series.length !== totalSerialesRequeridos) {
          throw new Error(
            `Debes escanear exactamente ${totalSerialesRequeridos} unidad(es) serializada(s) para despachar (escaneadas: ${series.length}).`
          );
        }

        const unidades = await tx.unidadFisica.findMany({
          where: {
            bodegaId: orden.bodegaOrigenId,
            estado: EstadoUnidad.DISPONIBLE,
            OR: [
              { numeroSerie: { in: series } },
              { imei1: { in: series } },
              { imei2: { in: series } },
            ],
          },
          select: {
            id: true,
            productoId: true,
            numeroSerie: true,
            imei1: true,
            imei2: true,
          },
        });

        const unidadesPorId = new Map<string, (typeof unidades)[number]>();
        for (const code of series) {
          const match = unidades.find(
            (u) =>
              u.numeroSerie === code || u.imei1 === code || u.imei2 === code
          );
          if (!match) {
            throw new Error(
              `La unidad ${code} no está DISPONIBLE en la bodega ${orden.bodegaOrigen.codigo}.`
            );
          }
          if (unidadesPorId.has(match.id)) {
            throw new Error(
              `La unidad ${match.numeroSerie} fue escaneada más de una vez (por serie e IMEI).`
            );
          }
          unidadesPorId.set(match.id, match);
        }

        const seleccionadas = Array.from(unidadesPorId.values());

        for (const linea of lineasSerializadas) {
          const countProducto = seleccionadas.filter(
            (u) => u.productoId === linea.productoId
          ).length;
          if (countProducto !== linea.cantidad) {
            throw new Error(
              `El SKU ${linea.producto.sku} requiere ${linea.cantidad} unidad(es), pero se escanearon ${countProducto}.`
            );
          }
        }

        const allowedProductIds = new Set(
          lineasSerializadas.map((l) => l.productoId)
        );
        for (const u of seleccionadas) {
          if (!allowedProductIds.has(u.productoId)) {
            throw new Error(
              `La unidad ${u.numeroSerie} no corresponde a ningún producto del traslado.`
            );
          }
        }

        for (const u of seleccionadas) {
          const upd = await tx.unidadFisica.updateMany({
            where: {
              id: u.id,
              bodegaId: orden.bodegaOrigenId,
              estado: EstadoUnidad.DISPONIBLE,
            },
            data: {
              estado: EstadoUnidad.EN_TRANSITO,
              ubicacionId: null,
            },
          });

          if (upd.count !== 1) {
            throw new Error(
              `Conflicto de concurrencia al despachar la unidad ${u.numeroSerie}.`
            );
          }

          await tx.historialMovimiento.create({
            data: {
              unidadFisicaId: u.id,
              usuarioId: actor.id,
              accion: "TRASLADO_SALIDA",
              estadoAnterior: EstadoUnidad.DISPONIBLE,
              estadoNuevo: EstadoUnidad.EN_TRANSITO,
              referencia: orden.codigo,
              notas: `Salida de ${orden.bodegaOrigen.codigo} hacia ${orden.bodegaDestino.codigo}`,
            },
          });
        }
      }

      for (const linea of lineasAccesorios) {
        const updStock = await tx.stockAccesorio.updateMany({
          where: {
            productoId: linea.productoId,
            bodegaId: orden.bodegaOrigenId,
            cantidadDisponible: { gte: linea.cantidad },
          },
          data: {
            cantidadDisponible: { decrement: linea.cantidad },
          },
        });

        if (updStock.count !== 1) {
          throw new Error(
            `Stock insuficiente para despachar ${linea.cantidad} uds de ${linea.producto.sku} desde ${orden.bodegaOrigen.codigo}.`
          );
        }

        const stockActual = await tx.stockAccesorio.findUniqueOrThrow({
          where: {
            productoId_bodegaId: {
              productoId: linea.productoId,
              bodegaId: orden.bodegaOrigenId,
            },
          },
          select: { id: true, cantidadDisponible: true },
        });

        await tx.movimientoAccesorio.create({
          data: {
            stockAccesorioId: stockActual.id,
            usuarioId: actor.id,
            accion: "TRASLADO_SALIDA",
            cantidad: -linea.cantidad,
            saldoResultante: stockActual.cantidadDisponible,
            referencia: orden.codigo,
            notas: `Salida hacia ${orden.bodegaDestino.codigo}`,
          },
        });
      }

      const updOrden = await tx.ordenTraslado.updateMany({
        where: {
          id: orden.id,
          estado: EstadoTraslado.PENDIENTE,
        },
        data: {
          estado: EstadoTraslado.EN_TRANSITO,
          fechaEnvio: new Date(),
        },
      });

      if (updOrden.count !== 1) {
        throw new Error(
          "La orden de traslado cambió de estado concurrentemente."
        );
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "TRASLADOS",
        accion: "DESPACHAR_ORDEN_TRASLADO",
        entidad: "OrdenTraslado",
        entidadId: orden.id,
        detalleJson: {
          codigo: orden.codigo,
          bodegaOrigenCodigo: orden.bodegaOrigen.codigo,
          bodegaDestinoCodigo: orden.bodegaDestino.codigo,
          seriesDespachadas: series,
        },
        tx,
      });

      return { id: orden.id, codigo: orden.codigo };
    });

    revalidateTrasladosPaths();
    return {
      ok: true,
      data: updated,
      message: `Traslado ${updated.codigo} despachado (EN_TRANSITO).`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo despachar el traslado.");
  }
}

export async function recibirOrdenTrasladoAction(
  input: z.input<typeof recibirTrasladoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = recibirTrasladoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Datos inválidos para recibir el traslado.",
      };
    }

    const { ordenTrasladoId, series, ubicacionDestinoId } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const orden = await tx.ordenTraslado.findUnique({
        where: { id: ordenTrasladoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          bodegaOrigenId: true,
          bodegaDestinoId: true,
          bodegaOrigen: { select: { codigo: true } },
          bodegaDestino: { select: { codigo: true } },
          detalles: {
            select: {
              id: true,
              productoId: true,
              cantidad: true,
              producto: {
                select: { id: true, sku: true, requiereSerie: true },
              },
            },
          },
        },
      });

      if (!orden) {
        throw new Error("La orden de traslado no existe.");
      }

      if (
        actor.rol === Rol.OPERADOR &&
        orden.bodegaDestinoId !== actor.bodegaId
      ) {
        throw new Error(
          "Solo el operador de la bodega de destino o un ADMIN puede recibir este traslado."
        );
      }

      if (orden.estado !== EstadoTraslado.EN_TRANSITO) {
        throw new Error(
          "Solo se pueden recibir traslados en estado EN_TRANSITO."
        );
      }

      let ubicacionCodigo: string | null = null;
      if (ubicacionDestinoId) {
        const ub = await tx.ubicacion.findFirst({
          where: { id: ubicacionDestinoId, bodegaId: orden.bodegaDestinoId },
          select: { id: true, codigo: true },
        });
        if (!ub) {
          throw new Error(
            "La ubicación seleccionada no pertenece a la bodega de destino."
          );
        }
        ubicacionCodigo = ub.codigo;
      }

      const movsSalida = await tx.historialMovimiento.findMany({
        where: {
          referencia: orden.codigo,
          accion: "TRASLADO_SALIDA",
        },
        select: { unidadFisicaId: true },
      });

      const unidadIdsSalida = movsSalida.map((m) => m.unidadFisicaId);
      const lineasSerializadas = orden.detalles.filter(
        (d) => d.producto.requiereSerie
      );

      if (lineasSerializadas.length > 0) {
        const unidadesEnTransito = await tx.unidadFisica.findMany({
          where: {
            id: { in: unidadIdsSalida },
            bodegaId: orden.bodegaOrigenId,
            estado: EstadoUnidad.EN_TRANSITO,
          },
          select: {
            id: true,
            numeroSerie: true,
            imei1: true,
            imei2: true,
          },
        });

        if (unidadesEnTransito.length !== unidadIdsSalida.length) {
          throw new Error(
            "Inconsistencia detectada: algunas unidades en tránsito ya no están pendientes de recepción."
          );
        }

        if (series.length !== unidadesEnTransito.length) {
          throw new Error(
            `Debes escanear todas las unidades enviadas (${unidadesEnTransito.length}) para confirmar la recepción.`
          );
        }

        const matchedIds = new Set<string>();
        for (const code of series) {
          const match = unidadesEnTransito.find(
            (u) =>
              u.numeroSerie === code || u.imei1 === code || u.imei2 === code
          );
          if (!match) {
            throw new Error(
              `El código ${code} no pertenece a las unidades en tránsito del traslado ${orden.codigo}.`
            );
          }
          if (matchedIds.has(match.id)) {
            throw new Error(
              `La unidad ${match.numeroSerie} fue escaneada más de una vez.`
            );
          }
          matchedIds.add(match.id);
        }

        for (const u of unidadesEnTransito) {
          const upd = await tx.unidadFisica.updateMany({
            where: {
              id: u.id,
              bodegaId: orden.bodegaOrigenId,
              estado: EstadoUnidad.EN_TRANSITO,
            },
            data: {
              estado: EstadoUnidad.DISPONIBLE,
              bodegaId: orden.bodegaDestinoId,
              ubicacionId: ubicacionDestinoId,
            },
          });

          if (upd.count !== 1) {
            throw new Error(
              `Conflicto de concurrencia al recibir la unidad ${u.numeroSerie}.`
            );
          }

          await tx.historialMovimiento.create({
            data: {
              unidadFisicaId: u.id,
              usuarioId: actor.id,
              accion: "TRASLADO_ENTRADA",
              estadoAnterior: EstadoUnidad.EN_TRANSITO,
              estadoNuevo: EstadoUnidad.DISPONIBLE,
              referencia: orden.codigo,
              notas: ubicacionCodigo
                ? `Recepción en ${orden.bodegaDestino.codigo} (${ubicacionCodigo})`
                : `Recepción en ${orden.bodegaDestino.codigo}`,
            },
          });
        }
      }

      const lineasAccesorios = orden.detalles.filter(
        (d) => !d.producto.requiereSerie
      );

      for (const linea of lineasAccesorios) {
        const stock = await tx.stockAccesorio.upsert({
          where: {
            productoId_bodegaId: {
              productoId: linea.productoId,
              bodegaId: orden.bodegaDestinoId,
            },
          },
          update: {
            cantidadDisponible: { increment: linea.cantidad },
          },
          create: {
            productoId: linea.productoId,
            bodegaId: orden.bodegaDestinoId,
            cantidadDisponible: linea.cantidad,
            cantidadReservada: 0,
          },
          select: { id: true, cantidadDisponible: true },
        });

        await tx.movimientoAccesorio.create({
          data: {
            stockAccesorioId: stock.id,
            usuarioId: actor.id,
            accion: "TRASLADO_ENTRADA",
            cantidad: linea.cantidad,
            saldoResultante: stock.cantidadDisponible,
            referencia: orden.codigo,
            notas: `Ingreso desde ${orden.bodegaOrigen.codigo}`,
          },
        });
      }

      for (const detalle of orden.detalles) {
        await tx.detalleTraslado.update({
          where: { id: detalle.id },
          data: { cantidadRecibida: detalle.cantidad },
        });
      }

      const updOrden = await tx.ordenTraslado.updateMany({
        where: {
          id: orden.id,
          estado: EstadoTraslado.EN_TRANSITO,
        },
        data: {
          estado: EstadoTraslado.RECIBIDA,
          fechaRecepcion: new Date(),
          recibidoPorId: actor.id,
        },
      });

      if (updOrden.count !== 1) {
        throw new Error(
          "La orden de traslado cambió de estado concurrentemente."
        );
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "TRASLADOS",
        accion: "RECIBIR_ORDEN_TRASLADO",
        entidad: "OrdenTraslado",
        entidadId: orden.id,
        detalleJson: {
          codigo: orden.codigo,
          bodegaOrigenCodigo: orden.bodegaOrigen.codigo,
          bodegaDestinoCodigo: orden.bodegaDestino.codigo,
          ubicacionDestinoId,
        },
        tx,
      });

      return { id: orden.id, codigo: orden.codigo };
    });

    revalidateTrasladosPaths();
    return {
      ok: true,
      data: updated,
      message: `Traslado ${updated.codigo} recibido correctamente en destino.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo recibir el traslado.");
  }
}

export async function cancelarOrdenTrasladoAction(
  input: z.input<typeof cancelarTrasladoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.OPERADOR]);
    const parsed = cancelarTrasladoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const orden = await tx.ordenTraslado.findUnique({
        where: { id: parsed.data.ordenTrasladoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          bodegaOrigenId: true,
        },
      });

      if (!orden) {
        throw new Error("La orden de traslado no existe.");
      }

      if (actor.rol === Rol.OPERADOR && orden.bodegaOrigenId !== actor.bodegaId) {
        throw new Error(
          "Solo el operador de la bodega de origen o un ADMIN puede cancelar este traslado."
        );
      }

      if (orden.estado !== EstadoTraslado.PENDIENTE) {
        throw new Error(
          "Solo se pueden cancelar traslados en estado PENDIENTE antes de su despacho."
        );
      }

      const upd = await tx.ordenTraslado.updateMany({
        where: { id: orden.id, estado: EstadoTraslado.PENDIENTE },
        data: { estado: EstadoTraslado.CANCELADA },
      });

      if (upd.count !== 1) {
        throw new Error("El traslado cambió de estado concurrentemente.");
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "TRASLADOS",
        accion: "CANCELAR_ORDEN_TRASLADO",
        entidad: "OrdenTraslado",
        entidadId: orden.id,
        detalleJson: { codigo: orden.codigo },
        tx,
      });

      return { id: orden.id, codigo: orden.codigo };
    });

    revalidateTrasladosPaths();
    return {
      ok: true,
      data: updated,
      message: `Traslado ${updated.codigo} cancelado.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo cancelar el traslado.");
  }
}
