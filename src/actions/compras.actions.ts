"use server";

import { Rol } from "@prisma/client";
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

export async function createProveedorAction(
  input: z.input<typeof proveedorSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = proveedorSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Datos de proveedor inválidos.",
      };
    }

    const created = await prisma.proveedor.create({
      data: parsed.data,
      select: { id: true, razonSocial: true },
    });

    revalidatePath("/compras");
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
    await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = updateProveedorSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Datos de proveedor inválidos.",
      };
    }

    const { id, ...data } = parsed.data;
    const updated = await prisma.proveedor.update({
      where: { id },
      data,
      select: { id: true, razonSocial: true },
    });

    revalidatePath("/compras");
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
    await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = toggleProveedorSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    const updated = await prisma.proveedor.update({
      where: { id: parsed.data.id },
      data: { activo: parsed.data.activo },
      select: { id: true, razonSocial: true, activo: true },
    });

    revalidatePath("/compras");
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
    await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = productoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de producto inválidos.",
      };
    }

    const created = await prisma.producto.create({
      data: parsed.data,
      select: { id: true, sku: true },
    });

    revalidatePath("/compras");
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
      }

      return nextProducto;
    });

    revalidatePath("/compras");
    revalidatePath("/admin");
    revalidatePath("/admin/auditoria");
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
    await requireAuth([Rol.COMPRAS, Rol.ADMIN]);
    const parsed = toggleProductoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    const updated = await prisma.producto.update({
      where: { id: parsed.data.id },
      data: { activo: parsed.data.activo },
      select: { id: true, sku: true, activo: true },
    });

    revalidatePath("/compras");
    return {
      ok: true,
      data: { id: updated.id },
      message: `Producto ${updated.sku} ${updated.activo ? "activado" : "desactivado"}.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo cambiar el estado del producto.");
  }
}
