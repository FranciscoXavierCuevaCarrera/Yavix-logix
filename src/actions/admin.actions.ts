"use server";

import { EstadoPedido, EstadoRMA, Rol } from "@prisma/client";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, toActionError } from "@/lib/action-result";
import { registrarAuditoriaSistema } from "@/lib/audit";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

const BCRYPT_COST = 12;

const bodegaSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^BOD-[A-Z0-9-]+$/,
      "El código de bodega debe iniciar con BOD- (ej. BOD-UIO-01)."
    ),
  nombre: z.string().trim().min(2, "El nombre de la bodega es requerido."),
  direccion: z.string().trim().min(4, "La dirección es requerida."),
  activa: z.boolean().default(true),
});

const updateBodegaSchema = bodegaSchema.extend({
  id: z.string().cuid("ID de bodega inválido."),
});

const toggleBodegaSchema = z.object({
  id: z.string().cuid("ID de bodega inválido."),
  activa: z.boolean(),
});

const ubicacionSchema = z.object({
  bodegaId: z.string().cuid("Bodega inválida."),
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9]+-[A-Z0-9]+-[A-Z0-9]+$/,
      "Usa el formato PASILLO-ESTANTE-NIVEL (ej. A-01-N2)."
    ),
});

const createUsuarioSchema = z
  .object({
    nombre: z.string().trim().min(2, "El nombre es requerido."),
    email: z.string().trim().toLowerCase().email("Correo inválido."),
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres."),
    rol: z.nativeEnum(Rol),
    bodegaId: z.string().cuid().nullable(),
    activo: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.rol === Rol.OPERADOR && !data.bodegaId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bodegaId"],
        message: "El rol OPERADOR requiere una bodega asignada.",
      });
    }
  });

const updateUsuarioSchema = z
  .object({
    id: z.string().cuid("ID de usuario inválido."),
    nombre: z.string().trim().min(2, "El nombre es requerido."),
    rol: z.nativeEnum(Rol),
    bodegaId: z.string().cuid().nullable(),
    activo: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.rol === Rol.OPERADOR && !data.bodegaId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bodegaId"],
        message: "El rol OPERADOR requiere una bodega asignada.",
      });
    }
  });

const toggleUsuarioSchema = z.object({
  id: z.string().cuid("ID de usuario inválido."),
  activo: z.boolean(),
});

export async function createBodegaAction(
  input: z.input<typeof bodegaSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth([Rol.ADMIN]);
    const parsed = bodegaSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de bodega inválidos.",
      };
    }

    const bodega = await prisma.bodega.create({
      data: parsed.data,
      select: { id: true },
    });

    revalidatePath("/admin");
    return {
      ok: true,
      data: { id: bodega.id },
      message: `Bodega ${parsed.data.codigo} creada correctamente.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo crear la bodega.");
  }
}

export async function updateBodegaAction(
  input: z.input<typeof updateBodegaSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth([Rol.ADMIN]);
    const parsed = updateBodegaSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de bodega inválidos.",
      };
    }

    const { id, ...data } = parsed.data;
    const bodega = await prisma.bodega.update({
      where: { id },
      data,
      select: { id: true },
    });

    revalidatePath("/admin");
    return {
      ok: true,
      data: { id: bodega.id },
      message: `Bodega ${data.codigo} actualizada.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo actualizar la bodega.");
  }
}

export async function toggleBodegaActivaAction(
  input: z.input<typeof toggleBodegaSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth([Rol.ADMIN]);
    const parsed = toggleBodegaSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    const bodega = await prisma.bodega.update({
      where: { id: parsed.data.id },
      data: { activa: parsed.data.activa },
      select: { id: true, codigo: true },
    });

    revalidatePath("/admin");
    return {
      ok: true,
      data: { id: bodega.id },
      message: `Bodega ${bodega.codigo} ${parsed.data.activa ? "activada" : "desactivada"}.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo actualizar el estado de bodega.");
  }
}

export async function createUbicacionAction(
  input: z.input<typeof ubicacionSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAuth([Rol.ADMIN]);
    const parsed = ubicacionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Datos de ubicación inválidos.",
      };
    }

    const ubicacion = await prisma.ubicacion.create({
      data: {
        bodegaId: parsed.data.bodegaId,
        codigo: parsed.data.codigo,
      },
      select: { id: true },
    });

    revalidatePath("/admin");
    return {
      ok: true,
      data: { id: ubicacion.id },
      message: `Ubicación ${parsed.data.codigo} registrada.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo crear la ubicación.");
  }
}

export async function createUsuarioAction(
  input: z.input<typeof createUsuarioSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN]);
    const parsed = createUsuarioSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de usuario inválidos.",
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_COST);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.usuario.create({
        data: {
          nombre: parsed.data.nombre,
          email: parsed.data.email,
          passwordHash,
          rol: parsed.data.rol,
          bodegaId: parsed.data.bodegaId,
          activo: parsed.data.activo,
        },
        select: {
          id: true,
          email: true,
          rol: true,
          bodegaId: true,
          activo: true,
        },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "USUARIOS",
        accion: "CREAR_USUARIO",
        entidad: "Usuario",
        entidadId: user.id,
        detalleJson: {
          email: user.email,
          rol: user.rol,
          bodegaId: user.bodegaId,
          activo: user.activo,
        },
        tx,
      });

      return user;
    });

    revalidatePath("/admin");
    revalidatePath("/admin/auditoria");
    return {
      ok: true,
      data: { id: created.id },
      message: `Usuario ${created.email} creado correctamente.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo crear el usuario.");
  }
}

export async function updateUsuarioAction(
  input: z.input<typeof updateUsuarioSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN]);
    const parsed = updateUsuarioSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de usuario inválidos.",
      };
    }

    const { id, nombre, rol, bodegaId, activo } = parsed.data;

    if (id === actor.id && !activo) {
      return {
        ok: false,
        error: "No puedes desactivar tu propia cuenta de administrador.",
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const anterior = await tx.usuario.findUnique({
        where: { id },
        select: {
          id: true,
          nombre: true,
          email: true,
          rol: true,
          bodegaId: true,
          activo: true,
        },
      });

      if (!anterior) {
        throw new Error("El usuario no existe.");
      }

      const nextUser = await tx.usuario.update({
        where: { id },
        data: { nombre, rol, bodegaId, activo },
        select: {
          id: true,
          nombre: true,
          email: true,
          rol: true,
          bodegaId: true,
          activo: true,
        },
      });

      if (anterior.rol !== nextUser.rol || anterior.bodegaId !== nextUser.bodegaId) {
        await registrarAuditoriaSistema({
          usuarioId: actor.id,
          rol: actor.rol,
          modulo: "USUARIOS",
          accion: "CAMBIO_ROL",
          entidad: "Usuario",
          entidadId: nextUser.id,
          detalleJson: {
            email: nextUser.email,
            rolAnterior: anterior.rol,
            rolNuevo: nextUser.rol,
            bodegaIdAnterior: anterior.bodegaId,
            bodegaIdNuevo: nextUser.bodegaId,
          },
          tx,
        });
      }

      if (anterior.activo !== nextUser.activo) {
        await registrarAuditoriaSistema({
          usuarioId: actor.id,
          rol: actor.rol,
          modulo: "USUARIOS",
          accion: nextUser.activo ? "ACTIVAR_USUARIO" : "DESACTIVAR_USUARIO",
          entidad: "Usuario",
          entidadId: nextUser.id,
          detalleJson: {
            email: nextUser.email,
            activoAnterior: anterior.activo,
            activoNuevo: nextUser.activo,
          },
          tx,
        });
      }

      if (
        anterior.rol === nextUser.rol &&
        anterior.bodegaId === nextUser.bodegaId &&
        anterior.activo === nextUser.activo &&
        anterior.nombre !== nextUser.nombre
      ) {
        await registrarAuditoriaSistema({
          usuarioId: actor.id,
          rol: actor.rol,
          modulo: "USUARIOS",
          accion: "EDITAR_USUARIO",
          entidad: "Usuario",
          entidadId: nextUser.id,
          detalleJson: {
            email: nextUser.email,
            nombreAnterior: anterior.nombre,
            nombreNuevo: nextUser.nombre,
          },
          tx,
        });
      }

      return nextUser;
    });

    revalidatePath("/admin");
    revalidatePath("/admin/auditoria");
    return {
      ok: true,
      data: { id: updated.id },
      message: `Usuario ${updated.email} actualizado.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo actualizar el usuario.");
  }
}

export async function toggleUsuarioActivoAction(
  input: z.input<typeof toggleUsuarioSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN]);
    const parsed = toggleUsuarioSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Solicitud inválida.",
      };
    }

    if (parsed.data.id === actor.id && !parsed.data.activo) {
      return {
        ok: false,
        error: "No puedes desactivar tu propia cuenta de administrador.",
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const anterior = await tx.usuario.findUnique({
        where: { id: parsed.data.id },
        select: { id: true, email: true, activo: true },
      });

      if (!anterior) {
        throw new Error("El usuario no existe.");
      }

      const nextUser = await tx.usuario.update({
        where: { id: parsed.data.id },
        data: { activo: parsed.data.activo },
        select: { id: true, email: true, activo: true },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "USUARIOS",
        accion: nextUser.activo ? "ACTIVAR_USUARIO" : "DESACTIVAR_USUARIO",
        entidad: "Usuario",
        entidadId: nextUser.id,
        detalleJson: {
          email: nextUser.email,
          activoAnterior: anterior.activo,
          activoNuevo: nextUser.activo,
        },
        tx,
      });

      return nextUser;
    });

    revalidatePath("/admin");
    revalidatePath("/admin/auditoria");
    return {
      ok: true,
      data: { id: updated.id },
      message: `Usuario ${updated.email} ${updated.activo ? "activado" : "desactivado"}.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo cambiar el estado del usuario.");
  }
}

const RETENTION_YEARS_SRI = 7;

const OPEN_RMA_STATES: EstadoRMA[] = [
  EstadoRMA.RECIBIDO_CLIENTE,
  EstadoRMA.EN_DIAGNOSTICO,
  EstadoRMA.ENVIADO_PROVEEDOR,
];

function addYears(date: Date, years: number): Date {
  const copy = new Date(date.getTime());
  copy.setFullYear(copy.getFullYear() + years);
  return copy;
}

const anonimizarPedidoLopdpSchema = z.object({
  pedidoId: z.string().cuid("ID de pedido inválido."),
  motivo: z
    .string()
    .trim()
    .min(10, "El motivo legal u operativo debe tener al menos 10 caracteres.")
    .max(500, "El motivo no puede superar los 500 caracteres."),
  confirmacion: z
    .string()
    .trim()
    .refine((val) => val === "ANONIMIZAR", {
      message:
        "Debes escribir exactamente ANONIMIZAR para confirmar la operación irreversible.",
    }),
  confirmacionExcepcionLegal: z.boolean().default(false),
});

export async function anonimizarPedidoLopdpAction(
  input: unknown
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN]);
    const parsed = anonimizarPedidoLopdpSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          "Datos de anonimización LOPDP inválidos.",
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      const pedido = await tx.pedidoVenta.findUnique({
        where: { id: parsed.data.pedidoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          clienteAnonimizado: true,
          fechaDespacho: true,
          createdAt: true,
          unidades: {
            select: {
              id: true,
              fechaFinGarantiaCliente: true,
            },
          },
        },
      });

      if (!pedido) {
        throw new Error("El pedido especificado no existe.");
      }

      if (pedido.clienteAnonimizado) {
        throw new Error(
          `El pedido ${pedido.codigo} ya fue anonimizado previamente.`
        );
      }

      if (
        pedido.estado !== EstadoPedido.DESPACHADO &&
        pedido.estado !== EstadoPedido.CANCELADO
      ) {
        throw new Error(
          `El pedido ${pedido.codigo} se encuentra en estado ${pedido.estado}. Solo se pueden anonimizar pedidos cerrados (DESPACHADO o CANCELADO).`
        );
      }

      const casosRMAAbiertos = await tx.casoRMA.count({
        where: {
          OR: [
            { unidadFisica: { pedidoVentaId: pedido.id } },
            { unidadReemplazo: { pedidoVentaId: pedido.id } },
          ],
          estado: { in: OPEN_RMA_STATES },
        },
      });

      if (casosRMAAbiertos > 0) {
        throw new Error(
          `El pedido ${pedido.codigo} tiene ${casosRMAAbiertos} caso(s) RMA abierto(s). Cierra todos los RMA antes de anonimizar.`
        );
      }

      const now = new Date();
      const unidadConGarantiaVigente = pedido.unidades.find(
        (unidad) =>
          unidad.fechaFinGarantiaCliente !== null &&
          unidad.fechaFinGarantiaCliente > now
      );

      if (unidadConGarantiaVigente) {
        throw new Error(
          `El pedido ${pedido.codigo} mantiene garantías de cliente vigentes (hasta ${unidadConGarantiaVigente.fechaFinGarantiaCliente?.toISOString().slice(0, 10)}).`
        );
      }

      const fechaBase = pedido.fechaDespacho ?? pedido.createdAt;
      const fechaFinRetencion = addYears(fechaBase, RETENTION_YEARS_SRI);
      const plazoTributarioCumplido = fechaFinRetencion <= now;

      if (!plazoTributarioCumplido && !parsed.data.confirmacionExcepcionLegal) {
        throw new Error(
          `El pedido ${pedido.codigo} aún está dentro del plazo legal de retención tributaria SRI (${RETENTION_YEARS_SRI} años, hasta ${fechaFinRetencion.toISOString().slice(0, 10)}). Confirma la excepción legal LOPDP para proceder.`
        );
      }

      const updated = await tx.pedidoVenta.updateMany({
        where: {
          id: pedido.id,
          clienteAnonimizado: false,
        },
        data: {
          clienteNombre: "CLIENTE ANONIMIZADO",
          clienteDocumento: "0000000000",
          clienteTelefono: null,
          clienteDireccion: "ANONIMIZADO",
          clienteAnonimizado: true,
        },
      });

      if (updated.count !== 1) {
        throw new Error(
          "El pedido fue anonimizado o modificado concurrentemente por otro usuario."
        );
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "SEGURIDAD_LOPDP",
        accion: "ANONIMIZAR_PII",
        entidad: "PedidoVenta",
        entidadId: pedido.id,
        detalleJson: {
          pedidoCodigo: pedido.codigo,
          estadoPedido: pedido.estado,
          plazoTributarioCumplido,
          excepcionLegalAplicada:
            !plazoTributarioCumplido && parsed.data.confirmacionExcepcionLegal,
          fechaFinRetencionSRI: fechaFinRetencion.toISOString().slice(0, 10),
          unidadesAsociadas: pedido.unidades.length,
          motivo: parsed.data.motivo,
        },
        tx,
      });

      return { id: pedido.id, codigo: pedido.codigo };
    });

    revalidatePath("/admin");
    revalidatePath("/admin/auditoria");
    revalidatePath("/pedidos");
    revalidatePath("/reportes");

    return {
      ok: true,
      data: result,
      message: `Datos personales del pedido ${result.codigo} anonimizados irreversiblemente conforme LOPDP.`,
    };
  } catch (error: unknown) {
    return toActionError(
      error,
      "No se pudo completar la anonimización LOPDP del pedido."
    );
  }
}
