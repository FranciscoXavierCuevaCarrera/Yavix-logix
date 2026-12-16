"use server";

import { EstadoOrdenCompra, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, toActionError } from "@/lib/action-result";
import { registrarAuditoriaSistema } from "@/lib/audit";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

const optionalEmailSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === "" || z.string().email().safeParse(val).success,
    "Correo de contacto inválido."
  )
  .transform((val) => (val === "" ? null : val));

const optionalTextSchema = z
  .string()
  .trim()
  .transform((val) => (val === "" ? null : val));

const optionalNullableTextSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => (!val ? null : val));

const proveedorSchema = z.object({
  ruc: z
    .string()
    .trim()
    .regex(/^\d{10,13}$/, "El RUC debe contener entre 10 y 13 dígitos."),
  razonSocial: z
    .string()
    .trim()
    .min(2, "La razón social del proveedor es requerida."),
  contacto: optionalTextSchema,
  email: optionalEmailSchema,
  telefono: optionalTextSchema,
  activo: z.boolean().default(true),
});

const updateProveedorSchema = proveedorSchema.extend({
  id: z.string().cuid("ID de proveedor inválido."),
});

const toggleProveedorSchema = z.object({
  id: z.string().cuid("ID de proveedor inválido."),
  activo: z.boolean(),
});

const decimalAmountSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Ingresa un monto válido (máximo 2 decimales).")
  .transform((val) => Number(val).toFixed(2));

const positiveDecimalAmountSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Ingresa un costo válido (máximo 2 decimales).")
  .refine((val) => Number(val) > 0, "El costo unitario debe ser mayor a 0.")
  .transform((val) => Number(val).toFixed(2));

const productoSchema = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "El SKU es requerido.")
    .regex(
      /^[A-Z0-9-]+$/,
      "El SKU solo puede contener letras mayúsculas, números y guiones."
    ),
  nombre: z.string().trim().min(2, "El nombre del producto es requerido."),
  marca: z.string().trim().min(1, "La marca es requerida."),
  categoria: z.string().trim().min(2, "La categoría es requerida."),
  requiereSerie: z.boolean(),
  mesesGarantiaCliente: z.coerce
    .number()
    .int()
    .min(0, "La garantía al cliente no puede ser negativa."),
  mesesGarantiaProveedor: z.coerce
    .number()
    .int()
    .min(0, "La garantía del proveedor no puede ser negativa."),
  stockMinimo: z.coerce
    .number()
    .int()
    .min(0, "El stock mínimo no puede ser negativo."),
  costoPromedio: decimalAmountSchema,
  precioVenta: decimalAmountSchema,
  activo: z.boolean().default(true),
});

const updateProductoSchema = productoSchema.extend({
  id: z.string().cuid("ID de producto inválido."),
});

const toggleProductoSchema = z.object({
  id: z.string().cuid("ID de producto inválido."),
  activo: z.boolean(),
});

const ordenCompraLineaSchema = z.object({
  productoId: z.string().cuid("Selecciona un producto válido."),
  cantidadOrdenada: z.coerce
    .number()
    .int("La cantidad debe ser un entero.")
    .positive("La cantidad ordenada debe ser mayor que cero."),
  costoUnitario: positiveDecimalAmountSchema,
});

const createOrdenCompraSchema = z
  .object({
    proveedorId: z.string().cuid("Selecciona un proveedor válido."),
    bodegaDestinoId: z.string().cuid("Selecciona una bodega de destino válida."),
    observaciones: optionalNullableTextSchema,
    lineas: z
      .array(ordenCompraLineaSchema)
      .min(1, "Agrega al menos un producto a la orden de compra."),
  })
  .superRefine((data, ctx) => {
    const vistos = new Set<string>();
    data.lineas.forEach((linea, idx) => {
      if (vistos.has(linea.productoId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["lineas", idx, "productoId"],
          message:
            "No repitas el mismo producto; ajusta la cantidad en una sola línea.",
        });
      }
      vistos.add(linea.productoId);
    });
  });

const ordenCompraIdSchema = z.object({
  id: z.string().cuid("ID de orden de compra inválido."),
});

const cancelarOrdenCompraSchema = z.object({
  id: z.string().cuid("ID de orden de compra inválido."),
  motivo: optionalNullableTextSchema,
});

function revalidateCatalogoYCompras(ordenId?: string) {
  revalidatePath("/compras");
  revalidatePath("/catalogo");
  revalidatePath("/catalogo/productos");
  revalidatePath("/catalogo/proveedores");
  revalidatePath("/admin");
  revalidatePath("/admin/auditoria");
  if (ordenId) {
    revalidatePath(`/compras/${ordenId}`);
  }
}

export async function createProveedorAction(
  input: z.input<typeof proveedorSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = proveedorSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Datos de proveedor inválidos.",
      };
    }

    const created = await prisma.$transaction(async (tx) => {
      const proveedor = await tx.proveedor.create({
        data: parsed.data,
        select: { id: true, ruc: true, razonSocial: true, activo: true },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "CATALOGO",
        accion: "CREAR_PROVEEDOR",
        entidad: "Proveedor",
        entidadId: proveedor.id,
        detalleJson: {
          ruc: proveedor.ruc,
          razonSocial: proveedor.razonSocial,
          activo: proveedor.activo,
        },
        tx,
      });

      return proveedor;
    });

    revalidateCatalogoYCompras();
    return {
      ok: true,
      data: { id: created.id },
      message: `Proveedor ${created.razonSocial} registrado.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo registrar el proveedor.");
  }
}

export async function updateProveedorAction(
  input: z.input<typeof updateProveedorSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = updateProveedorSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Datos de proveedor inválidos.",
      };
    }

    const { id, ...data } = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      const proveedor = await tx.proveedor.update({
        where: { id },
        data,
        select: { id: true, ruc: true, razonSocial: true, activo: true },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "CATALOGO",
        accion: "ACTUALIZAR_PROVEEDOR",
        entidad: "Proveedor",
        entidadId: proveedor.id,
        detalleJson: {
          ruc: proveedor.ruc,
          razonSocial: proveedor.razonSocial,
          activo: proveedor.activo,
        },
        tx,
      });

      return proveedor;
    });

    revalidateCatalogoYCompras();
    return {
      ok: true,
      data: { id: updated.id },
      message: `Proveedor ${updated.razonSocial} actualizado.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo actualizar el proveedor.");
  }
}

export async function toggleProveedorActivoAction(
  input: z.input<typeof toggleProveedorSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = toggleProveedorSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const proveedor = await tx.proveedor.update({
        where: { id: parsed.data.id },
        data: { activo: parsed.data.activo },
        select: { id: true, ruc: true, razonSocial: true, activo: true },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "CATALOGO",
        accion: "CAMBIO_ESTADO_PROVEEDOR",
        entidad: "Proveedor",
        entidadId: proveedor.id,
        detalleJson: {
          ruc: proveedor.ruc,
          razonSocial: proveedor.razonSocial,
          activo: proveedor.activo,
        },
        tx,
      });

      return proveedor;
    });

    revalidateCatalogoYCompras();
    return {
      ok: true,
      data: { id: updated.id },
      message: `Proveedor ${updated.razonSocial} ${updated.activo ? "activado" : "desactivado"}.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo actualizar el proveedor.");
  }
}

export async function createProductoAction(
  input: z.input<typeof productoSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = productoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de producto inválidos.",
      };
    }

    const created = await prisma.$transaction(async (tx) => {
      const producto = await tx.producto.create({
        data: parsed.data,
        select: {
          id: true,
          sku: true,
          nombre: true,
          costoPromedio: true,
          precioVenta: true,
        },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "CATALOGO",
        accion: "CREAR_PRODUCTO",
        entidad: "Producto",
        entidadId: producto.id,
        detalleJson: {
          sku: producto.sku,
          nombre: producto.nombre,
          costoPromedio: producto.costoPromedio.toFixed(2),
          precioVenta: producto.precioVenta.toFixed(2),
        },
        tx,
      });

      return producto;
    });

    revalidateCatalogoYCompras();
    return {
      ok: true,
      data: { id: created.id },
      message: `Producto ${created.sku} creado en el catálogo.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo crear el producto.");
  }
}

export async function updateProductoAction(
  input: z.input<typeof updateProductoSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = updateProductoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de producto inválidos.",
      };
    }

    const { id, ...data } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const anterior = await tx.producto.findUnique({
        where: { id },
        select: {
          id: true,
          sku: true,
          costoPromedio: true,
          precioVenta: true,
        },
      });

      if (!anterior) {
        throw new Error("El producto no existe.");
      }

      const nextProducto = await tx.producto.update({
        where: { id },
        data,
        select: {
          id: true,
          sku: true,
          costoPromedio: true,
          precioVenta: true,
        },
      });

      const costoAnteriorStr = anterior.costoPromedio.toFixed(2);
      const precioAnteriorStr = anterior.precioVenta.toFixed(2);
      const costoNuevoStr = nextProducto.costoPromedio.toFixed(2);
      const precioNuevoStr = nextProducto.precioVenta.toFixed(2);

      if (
        costoAnteriorStr !== costoNuevoStr ||
        precioAnteriorStr !== precioNuevoStr
      ) {
        await registrarAuditoriaSistema({
          usuarioId: actor.id,
          rol: actor.rol,
          modulo: "CATALOGO",
          accion: "CAMBIO_COSTO_PRECIO",
          entidad: "Producto",
          entidadId: nextProducto.id,
          detalleJson: {
            sku: nextProducto.sku,
            costoPromedioAnterior: costoAnteriorStr,
            costoPromedioNuevo: costoNuevoStr,
            precioVentaAnterior: precioAnteriorStr,
            precioVentaNuevo: precioNuevoStr,
          },
          tx,
        });
      } else {
        await registrarAuditoriaSistema({
          usuarioId: actor.id,
          rol: actor.rol,
          modulo: "CATALOGO",
          accion: "ACTUALIZAR_PRODUCTO",
          entidad: "Producto",
          entidadId: nextProducto.id,
          detalleJson: {
            sku: nextProducto.sku,
          },
          tx,
        });
      }

      return nextProducto;
    });

    revalidateCatalogoYCompras();
    return {
      ok: true,
      data: { id: updated.id },
      message: `Producto ${updated.sku} actualizado.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo actualizar el producto.");
  }
}

export async function toggleProductoActivoAction(
  input: z.input<typeof toggleProductoSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = toggleProductoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const producto = await tx.producto.update({
        where: { id: parsed.data.id },
        data: { activo: parsed.data.activo },
        select: { id: true, sku: true, activo: true },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "CATALOGO",
        accion: "CAMBIO_ESTADO_PRODUCTO",
        entidad: "Producto",
        entidadId: producto.id,
        detalleJson: {
          sku: producto.sku,
          activo: producto.activo,
        },
        tx,
      });

      return producto;
    });

    revalidateCatalogoYCompras();
    return {
      ok: true,
      data: { id: updated.id },
      message: `Producto ${updated.sku} ${updated.activo ? "activado" : "desactivado"}.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo cambiar el estado del producto.");
  }
}

export async function createOrdenCompraAction(
  input: z.input<typeof createOrdenCompraSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = createOrdenCompraSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Datos de orden de compra inválidos.",
      };
    }

    const { proveedorId, bodegaDestinoId, observaciones, lineas } = parsed.data;
    const productoIds = lineas.map((l) => l.productoId);

    const created = await prisma.$transaction(async (tx) => {
      const [proveedor, bodega, productos] = await Promise.all([
        tx.proveedor.findUnique({
          where: { id: proveedorId },
          select: { id: true, activo: true, razonSocial: true },
        }),
        tx.bodega.findUnique({
          where: { id: bodegaDestinoId },
          select: { id: true, activa: true, codigo: true },
        }),
        tx.producto.findMany({
          where: { id: { in: productoIds }, activo: true },
          select: { id: true, sku: true },
        }),
      ]);

      if (!proveedor || !proveedor.activo) {
        throw new Error(
          "El proveedor seleccionado no existe o está inactivo."
        );
      }

      if (!bodega || !bodega.activa) {
        throw new Error(
          "La bodega de destino seleccionada no existe o está inactiva."
        );
      }

      if (productos.length !== productoIds.length) {
        throw new Error(
          "Uno o más productos seleccionados no existen o están inactivos."
        );
      }

      const year = new Date().getFullYear();
      const prefix = `OC-${year}-`;
      const ultimaOrden = await tx.ordenCompra.findFirst({
        where: { codigo: { startsWith: prefix } },
        orderBy: { codigo: "desc" },
        select: { codigo: true },
      });

      const lastNumber = ultimaOrden
        ? Number.parseInt(ultimaOrden.codigo.slice(prefix.length), 10) || 0
        : 0;
      const codigo = `${prefix}${String(lastNumber + 1).padStart(4, "0")}`;

      const orden = await tx.ordenCompra.create({
        data: {
          codigo,
          proveedorId,
          bodegaDestinoId,
          creadoPorId: actor.id,
          estado: EstadoOrdenCompra.BORRADOR,
          observaciones,
          detalles: {
            create: lineas.map((linea) => ({
              productoId: linea.productoId,
              cantidadOrdenada: linea.cantidadOrdenada,
              cantidadRecibida: 0,
              costoUnitario: linea.costoUnitario,
            })),
          },
        },
        select: {
          id: true,
          codigo: true,
        },
      });

      const montoTotal = lineas
        .reduce(
          (acc, l) => acc + l.cantidadOrdenada * Number(l.costoUnitario),
          0
        )
        .toFixed(2);

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "COMPRAS",
        accion: "CREAR_ORDEN_COMPRA",
        entidad: "OrdenCompra",
        entidadId: orden.id,
        detalleJson: {
          codigo: orden.codigo,
          proveedorId,
          proveedorRazonSocial: proveedor.razonSocial,
          bodegaDestinoId,
          bodegaCodigo: bodega.codigo,
          totalLineas: lineas.length,
          montoTotal,
        },
        tx,
      });

      return orden;
    });

    revalidateCatalogoYCompras(created.id);
    return {
      ok: true,
      data: created,
      message: `Orden de compra ${created.codigo} creada en estado BORRADOR.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo crear la orden de compra.");
  }
}

export async function aprobarOrdenCompraAction(
  input: z.input<typeof ordenCompraIdSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = ordenCompraIdSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "ID de orden de compra inválido.",
      };
    }

    const { id } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const orden = await tx.ordenCompra.findUnique({
        where: { id },
        select: {
          id: true,
          codigo: true,
          estado: true,
          _count: { select: { detalles: true } },
        },
      });

      if (!orden) {
        throw new Error("La orden de compra no existe.");
      }

      if (orden.estado !== EstadoOrdenCompra.BORRADOR) {
        throw new Error(
          "Solo se pueden aprobar órdenes de compra en estado BORRADOR."
        );
      }

      if (orden._count.detalles === 0) {
        throw new Error("La orden de compra no contiene líneas de detalle.");
      }

      const result = await tx.ordenCompra.updateMany({
        where: {
          id: orden.id,
          estado: EstadoOrdenCompra.BORRADOR,
        },
        data: {
          estado: EstadoOrdenCompra.APROBADA,
        },
      });

      if (result.count !== 1) {
        throw new Error(
          "La orden de compra cambió de estado concurrentemente. Recarga la página."
        );
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "COMPRAS",
        accion: "APROBAR_ORDEN_COMPRA",
        entidad: "OrdenCompra",
        entidadId: orden.id,
        detalleJson: {
          codigo: orden.codigo,
          estadoAnterior: EstadoOrdenCompra.BORRADOR,
          estadoNuevo: EstadoOrdenCompra.APROBADA,
        },
        tx,
      });

      return { id: orden.id, codigo: orden.codigo };
    });

    revalidateCatalogoYCompras(updated.id);
    revalidatePath("/recepcion");
    return {
      ok: true,
      data: updated,
      message: `Orden ${updated.codigo} aprobada y lista para recepción.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo aprobar la orden de compra.");
  }
}

export async function cancelarOrdenCompraAction(
  input: z.input<typeof cancelarOrdenCompraSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = cancelarOrdenCompraSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Solicitud de cancelación inválida.",
      };
    }

    const { id, motivo } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const orden = await tx.ordenCompra.findUnique({
        where: { id },
        select: {
          id: true,
          codigo: true,
          estado: true,
          detalles: {
            select: { cantidadRecibida: true },
          },
        },
      });

      if (!orden) {
        throw new Error("La orden de compra no existe.");
      }

      const estadosCancelables: readonly EstadoOrdenCompra[] = [
        EstadoOrdenCompra.BORRADOR,
        EstadoOrdenCompra.APROBADA,
      ];

      if (!estadosCancelables.includes(orden.estado)) {
        throw new Error(
          "Solo se pueden cancelar órdenes en estado BORRADOR o APROBADA."
        );
      }

      if (orden.detalles.some((d) => d.cantidadRecibida > 0)) {
        throw new Error(
          "No es posible cancelar una orden que ya registra unidades recibidas."
        );
      }

      const result = await tx.ordenCompra.updateMany({
        where: {
          id: orden.id,
          estado: {
            in: [EstadoOrdenCompra.BORRADOR, EstadoOrdenCompra.APROBADA],
          },
        },
        data: {
          estado: EstadoOrdenCompra.CANCELADA,
        },
      });

      if (result.count !== 1) {
        throw new Error(
          "La orden de compra cambió de estado concurrentemente. Recarga la página."
        );
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "COMPRAS",
        accion: "CANCELAR_ORDEN_COMPRA",
        entidad: "OrdenCompra",
        entidadId: orden.id,
        detalleJson: {
          codigo: orden.codigo,
          estadoAnterior: orden.estado,
          estadoNuevo: EstadoOrdenCompra.CANCELADA,
          motivo: motivo ?? null,
        },
        tx,
      });

      return { id: orden.id, codigo: orden.codigo };
    });

    revalidateCatalogoYCompras(updated.id);
    revalidatePath("/recepcion");
    return {
      ok: true,
      data: updated,
      message: `Orden ${updated.codigo} cancelada.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo cancelar la orden de compra.");
  }
}
