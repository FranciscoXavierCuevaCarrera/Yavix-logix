"use server";

import { EstadoRMA, EstadoUnidad, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, toActionError } from "@/lib/action-result";
import { registrarAuditoriaSistema } from "@/lib/audit";
import { requireAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

const buscarUnidadSchema = z.object({
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Ingresa o escanea un número de serie o IMEI."),
});

const crearCasoSchema = z.object({
  unidadFisicaId: z.string().cuid("Unidad física inválida."),
  fallaReportada: z
    .string()
    .trim()
    .min(5, "Describe la falla reportada (mínimo 5 caracteres).")
    .max(500),
});

const diagnosticoSchema = z.object({
  casoId: z.string().cuid("Caso RMA inválido."),
  diagnostico: z
    .string()
    .trim()
    .min(5, "Ingresa el diagnóstico técnico (mínimo 5 caracteres).")
    .max(800),
});

const enviarProveedorSchema = z.object({
  casoId: z.string().cuid("Caso RMA inválido."),
  guiaRetornoProv: z
    .string()
    .trim()
    .min(2, "Ingresa la guía de envío al proveedor.")
    .max(100),
});

const rechazarCasoSchema = z.object({
  casoId: z.string().cuid("Caso RMA inválido."),
  resolucionNotas: z
    .string()
    .trim()
    .min(5, "Indica el motivo del rechazo (mínimo 5 caracteres).")
    .max(500),
  devolverAlCliente: z.boolean().default(true),
});

const notaCreditoSchema = z.object({
  casoId: z.string().cuid("Caso RMA inválido."),
  resolucionNotas: z
    .string()
    .trim()
    .min(5, "Ingresa los detalles de la nota de crédito.")
    .max(500),
});

const reemplazoSchema = z.object({
  casoId: z.string().cuid("Caso RMA inválido."),
  codigoReemplazo: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Escanea o ingresa la serie/IMEI de reemplazo."),
  resolucionNotas: z
    .string()
    .trim()
    .min(4, "Ingresa notas de la resolución por reemplazo.")
    .max(500),
});

export interface UnidadGarantiaLookup {
  id: string;
  numeroSerie: string;
  imei1: string | null;
  imei2: string | null;
  estado: EstadoUnidad;
  sku: string;
  productoNombre: string;
  proveedorNombre: string;
  pedidoCodigo: string | null;
  clienteNombre: string | null;
  fechaDespacho: string | null;
  fechaFinGarantiaCliente: string | null;
  fechaFinGarantiaProveedor: string | null;
  garantiaClienteVigente: boolean;
  garantiaProveedorVigente: boolean;
  tieneCasoAbierto: boolean;
}

function revalidateRmaPaths() {
  revalidatePath("/rma");
  revalidatePath("/inventario");
  revalidatePath("/admin");
  revalidatePath("/admin/auditoria");
}

export async function buscarUnidadGarantiaAction(
  input: z.input<typeof buscarUnidadSchema>
): Promise<ActionResult<UnidadGarantiaLookup>> {
  try {
    await requireAuth([Rol.ADMIN, Rol.POSTVENTA]);
    const parsed = buscarUnidadSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Código inválido.",
      };
    }

    const { codigo } = parsed.data;
    const unidad = await prisma.unidadFisica.findFirst({
      where: {
        OR: [{ numeroSerie: codigo }, { imei1: codigo }, { imei2: codigo }],
      },
      select: {
        id: true,
        numeroSerie: true,
        imei1: true,
        imei2: true,
        estado: true,
        fechaDespacho: true,
        fechaFinGarantiaCliente: true,
        fechaFinGarantiaProveedor: true,
        producto: { select: { sku: true, nombre: true } },
        proveedor: { select: { razonSocial: true } },
        pedidoVenta: { select: { codigo: true, clienteNombre: true } },
        casosRMAOriginal: {
          where: {
            estado: {
              in: [
                EstadoRMA.RECIBIDO_CLIENTE,
                EstadoRMA.EN_DIAGNOSTICO,
                EstadoRMA.ENVIADO_PROVEEDOR,
              ],
            },
          },
          select: { id: true },
        },
      },
    });

    if (!unidad) {
      return {
        ok: false,
        error: `No se encontró ninguna unidad registrada con el código ${codigo}.`,
      };
    }

    const now = new Date();
    const garantiaClienteVigente = Boolean(
      unidad.fechaFinGarantiaCliente && now <= unidad.fechaFinGarantiaCliente
    );
    const garantiaProveedorVigente = Boolean(
      unidad.fechaFinGarantiaProveedor &&
        now <= unidad.fechaFinGarantiaProveedor
    );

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
        proveedorNombre: unidad.proveedor.razonSocial,
        pedidoCodigo: unidad.pedidoVenta?.codigo ?? null,
        clienteNombre: unidad.pedidoVenta?.clienteNombre ?? null,
        fechaDespacho: unidad.fechaDespacho?.toISOString() ?? null,
        fechaFinGarantiaCliente:
          unidad.fechaFinGarantiaCliente?.toISOString() ?? null,
        fechaFinGarantiaProveedor:
          unidad.fechaFinGarantiaProveedor?.toISOString() ?? null,
        garantiaClienteVigente,
        garantiaProveedorVigente,
        tieneCasoAbierto: unidad.casosRMAOriginal.length > 0,
      },
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo consultar la unidad.");
  }
}

export async function crearCasoRmaAction(
  input: z.input<typeof crearCasoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.POSTVENTA]);
    const parsed = crearCasoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de RMA inválidos.",
      };
    }

    const { unidadFisicaId, fallaReportada } = parsed.data;

    const created = await prisma.$transaction(async (tx) => {
      const unidad = await tx.unidadFisica.findUnique({
        where: { id: unidadFisicaId },
        select: {
          id: true,
          numeroSerie: true,
          estado: true,
          proveedorId: true,
          fechaFinGarantiaCliente: true,
          fechaFinGarantiaProveedor: true,
          producto: { select: { sku: true } },
        },
      });

      if (!unidad) {
        throw new Error("La unidad física no existe.");
      }

      if (
        unidad.estado !== EstadoUnidad.DESPACHADO &&
        unidad.estado !== EstadoUnidad.DEVUELTO_CLIENTE
      ) {
        throw new Error(
          `Solo se pueden abrir casos RMA para unidades DESPACHADO o DEVUELTO_CLIENTE (actual: ${unidad.estado}).`
        );
      }

      const abierto = await tx.casoRMA.findFirst({
        where: {
          unidadFisicaId: unidad.id,
          estado: {
            in: [
              EstadoRMA.RECIBIDO_CLIENTE,
              EstadoRMA.EN_DIAGNOSTICO,
              EstadoRMA.ENVIADO_PROVEEDOR,
            ],
          },
        },
        select: { codigo: true },
      });

      if (abierto) {
        throw new Error(
          `La unidad ya tiene un caso RMA activo (${abierto.codigo}).`
        );
      }

      const now = new Date();
      const garantiaClienteVigente = Boolean(
        unidad.fechaFinGarantiaCliente && now <= unidad.fechaFinGarantiaCliente
      );
      const garantiaProveedorVigente = Boolean(
        unidad.fechaFinGarantiaProveedor &&
          now <= unidad.fechaFinGarantiaProveedor
      );

      const year = now.getFullYear();
      const prefix = `RMA-${year}-`;
      const ultimo = await tx.casoRMA.findFirst({
        where: { codigo: { startsWith: prefix } },
        orderBy: { codigo: "desc" },
        select: { codigo: true },
      });
      const lastNumber = ultimo
        ? Number.parseInt(ultimo.codigo.slice(prefix.length), 10) || 0
        : 0;
      const codigo = `${prefix}${String(lastNumber + 1).padStart(4, "0")}`;

      const updUnidad = await tx.unidadFisica.updateMany({
        where: {
          id: unidad.id,
          estado: {
            in: [EstadoUnidad.DESPACHADO, EstadoUnidad.DEVUELTO_CLIENTE],
          },
        },
        data: { estado: EstadoUnidad.EN_RMA_CLIENTE },
      });

      if (updUnidad.count !== 1) {
        throw new Error(
          "Conflicto de concurrencia al ingresar la unidad a RMA."
        );
      }

      const caso = await tx.casoRMA.create({
        data: {
          codigo,
          unidadFisicaId: unidad.id,
          proveedorId: unidad.proveedorId,
          atendidoPorId: actor.id,
          estado: EstadoRMA.RECIBIDO_CLIENTE,
          garantiaClienteVigente,
          garantiaProveedorVigente,
          fallaReportada,
        },
        select: { id: true, codigo: true },
      });

      await tx.historialMovimiento.create({
        data: {
          unidadFisicaId: unidad.id,
          usuarioId: actor.id,
          accion: "INGRESO_RMA",
          estadoAnterior: unidad.estado,
          estadoNuevo: EstadoUnidad.EN_RMA_CLIENTE,
          referencia: caso.codigo,
          notas: fallaReportada,
        },
      });

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "RMA",
        accion: "CREAR_CASO_RMA",
        entidad: "CasoRMA",
        entidadId: caso.id,
        detalleJson: {
          codigo: caso.codigo,
          numeroSerie: unidad.numeroSerie,
          sku: unidad.producto.sku,
          garantiaClienteVigente,
          garantiaProveedorVigente,
        },
        tx,
      });

      return caso;
    });

    revalidateRmaPaths();
    return {
      ok: true,
      data: created,
      message: `Caso ${created.codigo} abierto en estado RECIBIDO_CLIENTE.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo abrir el caso RMA.");
  }
}

export async function registrarDiagnosticoRmaAction(
  input: z.input<typeof diagnosticoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.POSTVENTA]);
    const parsed = diagnosticoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Diagnóstico inválido.",
      };
    }

    const { casoId, diagnostico } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const caso = await tx.casoRMA.findUnique({
        where: { id: casoId },
        select: { id: true, codigo: true, estado: true },
      });
      if (!caso) throw new Error("El caso RMA no existe.");
      if (caso.estado !== EstadoRMA.RECIBIDO_CLIENTE) {
        throw new Error(
          "Solo se pueden diagnosticar casos en estado RECIBIDO_CLIENTE."
        );
      }

      const upd = await tx.casoRMA.updateMany({
        where: { id: caso.id, estado: EstadoRMA.RECIBIDO_CLIENTE },
        data: {
          estado: EstadoRMA.EN_DIAGNOSTICO,
          diagnostico,
        },
      });
      if (upd.count !== 1) {
        throw new Error("El caso RMA cambió de estado concurrentemente.");
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "RMA",
        accion: "DIAGNOSTICAR_CASO_RMA",
        entidad: "CasoRMA",
        entidadId: caso.id,
        detalleJson: { codigo: caso.codigo, diagnostico },
        tx,
      });

      return { id: caso.id, codigo: caso.codigo };
    });

    revalidateRmaPaths();
    return {
      ok: true,
      data: updated,
      message: `Diagnóstico registrado en ${updated.codigo} (EN_DIAGNOSTICO).`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo registrar el diagnóstico.");
  }
}

export async function enviarProveedorRmaAction(
  input: z.input<typeof enviarProveedorSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.POSTVENTA]);
    const parsed = enviarProveedorSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
      };
    }

    const { casoId, guiaRetornoProv } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const caso = await tx.casoRMA.findUnique({
        where: { id: casoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          unidadFisicaId: true,
          unidadFisica: { select: { estado: true, numeroSerie: true } },
        },
      });

      if (!caso) throw new Error("El caso RMA no existe.");
      if (
        caso.estado !== EstadoRMA.RECIBIDO_CLIENTE &&
        caso.estado !== EstadoRMA.EN_DIAGNOSTICO
      ) {
        throw new Error(
          "Solo se pueden enviar a proveedor casos en RECIBIDO_CLIENTE o EN_DIAGNOSTICO."
        );
      }

      const updUnidad = await tx.unidadFisica.updateMany({
        where: {
          id: caso.unidadFisicaId,
          estado: EstadoUnidad.EN_RMA_CLIENTE,
        },
        data: { estado: EstadoUnidad.EN_RMA_PROVEEDOR },
      });
      if (updUnidad.count !== 1) {
        throw new Error(
          "La unidad ya no está en estado EN_RMA_CLIENTE."
        );
      }

      await tx.historialMovimiento.create({
        data: {
          unidadFisicaId: caso.unidadFisicaId,
          usuarioId: actor.id,
          accion: "RETORNO_PROVEEDOR",
          estadoAnterior: EstadoUnidad.EN_RMA_CLIENTE,
          estadoNuevo: EstadoUnidad.EN_RMA_PROVEEDOR,
          referencia: caso.codigo,
          notas: `Guía retorno proveedor: ${guiaRetornoProv}`,
        },
      });

      const updCaso = await tx.casoRMA.updateMany({
        where: {
          id: caso.id,
          estado: {
            in: [EstadoRMA.RECIBIDO_CLIENTE, EstadoRMA.EN_DIAGNOSTICO],
          },
        },
        data: {
          estado: EstadoRMA.ENVIADO_PROVEEDOR,
          guiaRetornoProv,
          fechaEnvioProveedor: new Date(),
        },
      });
      if (updCaso.count !== 1) {
        throw new Error("El caso RMA cambió de estado concurrentemente.");
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "RMA",
        accion: "ENVIAR_RMA_PROVEEDOR",
        entidad: "CasoRMA",
        entidadId: caso.id,
        detalleJson: {
          codigo: caso.codigo,
          numeroSerie: caso.unidadFisica.numeroSerie,
          guiaRetornoProv,
        },
        tx,
      });

      return { id: caso.id, codigo: caso.codigo };
    });

    revalidateRmaPaths();
    return {
      ok: true,
      data: updated,
      message: `Caso ${updated.codigo} enviado a proveedor (ENVIADO_PROVEEDOR).`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo registrar el envío al proveedor.");
  }
}

export async function rechazarRmaAction(
  input: z.input<typeof rechazarCasoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.POSTVENTA]);
    const parsed = rechazarCasoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
      };
    }

    const { casoId, resolucionNotas, devolverAlCliente } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const caso = await tx.casoRMA.findUnique({
        where: { id: casoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          unidadFisicaId: true,
        },
      });

      if (!caso) throw new Error("El caso RMA no existe.");
      if (
        caso.estado !== EstadoRMA.RECIBIDO_CLIENTE &&
        caso.estado !== EstadoRMA.EN_DIAGNOSTICO
      ) {
        throw new Error(
          "Solo se pueden rechazar casos en RECIBIDO_CLIENTE o EN_DIAGNOSTICO."
        );
      }

      const now = new Date();

      if (devolverAlCliente) {
        const updUnidad = await tx.unidadFisica.updateMany({
          where: {
            id: caso.unidadFisicaId,
            estado: EstadoUnidad.EN_RMA_CLIENTE,
          },
          data: { estado: EstadoUnidad.DEVUELTO_CLIENTE },
        });
        if (updUnidad.count !== 1) {
          throw new Error("La unidad no está en estado EN_RMA_CLIENTE.");
        }

        await tx.historialMovimiento.create({
          data: {
            unidadFisicaId: caso.unidadFisicaId,
            usuarioId: actor.id,
            accion: "DEVUELTO_CLIENTE",
            estadoAnterior: EstadoUnidad.EN_RMA_CLIENTE,
            estadoNuevo: EstadoUnidad.DEVUELTO_CLIENTE,
            referencia: caso.codigo,
            notas: resolucionNotas,
          },
        });
      }

      const updCaso = await tx.casoRMA.updateMany({
        where: {
          id: caso.id,
          estado: {
            in: [EstadoRMA.RECIBIDO_CLIENTE, EstadoRMA.EN_DIAGNOSTICO],
          },
        },
        data: {
          estado: EstadoRMA.RECHAZADO,
          resolucionNotas,
          fechaCierre: now,
          ...(devolverAlCliente ? { fechaEntregaCliente: now } : {}),
        },
      });
      if (updCaso.count !== 1) {
        throw new Error("El caso RMA cambió de estado concurrentemente.");
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "RMA",
        accion: "RECHAZAR_CASO_RMA",
        entidad: "CasoRMA",
        entidadId: caso.id,
        detalleJson: {
          codigo: caso.codigo,
          devolverAlCliente,
          resolucionNotas,
        },
        tx,
      });

      return { id: caso.id, codigo: caso.codigo };
    });

    revalidateRmaPaths();
    return {
      ok: true,
      data: updated,
      message: `Caso ${updated.codigo} cerrado como RECHAZADO.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo rechazar el caso RMA.");
  }
}

export async function resolverRmaNotaCreditoAction(
  input: z.input<typeof notaCreditoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.POSTVENTA]);
    const parsed = notaCreditoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
      };
    }

    const { casoId, resolucionNotas } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const caso = await tx.casoRMA.findUnique({
        where: { id: casoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          unidadFisicaId: true,
          unidadFisica: { select: { estado: true, numeroSerie: true } },
        },
      });

      if (!caso) throw new Error("El caso RMA no existe.");
      if (
        caso.estado !== EstadoRMA.EN_DIAGNOSTICO &&
        caso.estado !== EstadoRMA.ENVIADO_PROVEEDOR
      ) {
        throw new Error(
          "El caso debe estar en EN_DIAGNOSTICO o ENVIADO_PROVEEDOR para cerrar por nota de crédito."
        );
      }

      const updUnidad = await tx.unidadFisica.updateMany({
        where: {
          id: caso.unidadFisicaId,
          estado: {
            in: [EstadoUnidad.EN_RMA_CLIENTE, EstadoUnidad.EN_RMA_PROVEEDOR],
          },
        },
        data: {
          estado: EstadoUnidad.BAJA,
          ubicacionId: null,
        },
      });
      if (updUnidad.count !== 1) {
        throw new Error("La unidad defectuosa no está en estado RMA activo.");
      }

      await tx.historialMovimiento.create({
        data: {
          unidadFisicaId: caso.unidadFisicaId,
          usuarioId: actor.id,
          accion: "BAJA_RMA",
          estadoAnterior: caso.unidadFisica.estado,
          estadoNuevo: EstadoUnidad.BAJA,
          referencia: caso.codigo,
          notas: `Nota de crédito: ${resolucionNotas}`,
        },
      });

      const updCaso = await tx.casoRMA.updateMany({
        where: {
          id: caso.id,
          estado: {
            in: [EstadoRMA.EN_DIAGNOSTICO, EstadoRMA.ENVIADO_PROVEEDOR],
          },
        },
        data: {
          estado: EstadoRMA.RESUELTO_NOTA_CREDITO,
          resolucionNotas,
          fechaCierre: new Date(),
        },
      });
      if (updCaso.count !== 1) {
        throw new Error("El caso RMA cambió de estado concurrentemente.");
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "RMA",
        accion: "CIERRE_RMA_NOTA_CREDITO",
        entidad: "CasoRMA",
        entidadId: caso.id,
        detalleJson: {
          codigo: caso.codigo,
          numeroSerieBaja: caso.unidadFisica.numeroSerie,
          resolucionNotas,
        },
        tx,
      });

      return { id: caso.id, codigo: caso.codigo };
    });

    revalidateRmaPaths();
    return {
      ok: true,
      data: updated,
      message: `Caso ${updated.codigo} resuelto por nota de crédito (unidad en BAJA).`,
    };
  } catch (error: unknown) {
    return toActionError(
      error,
      "No se pudo cerrar el caso por nota de crédito."
    );
  }
}

export async function resolverRmaReemplazoAction(
  input: z.input<typeof reemplazoSchema>
): Promise<ActionResult<{ id: string; codigo: string }>> {
  try {
    const actor = await requireAuth([Rol.ADMIN, Rol.POSTVENTA]);
    const parsed = reemplazoSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Datos de reemplazo inválidos.",
      };
    }

    const { casoId, codigoReemplazo, resolucionNotas } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const caso = await tx.casoRMA.findUnique({
        where: { id: casoId },
        select: {
          id: true,
          codigo: true,
          estado: true,
          unidadFisicaId: true,
          unidadFisica: {
            select: {
              id: true,
              numeroSerie: true,
              productoId: true,
              estado: true,
              pedidoVentaId: true,
              fechaFinGarantiaCliente: true,
            },
          },
        },
      });

      if (!caso) throw new Error("El caso RMA no existe.");
      if (
        caso.estado !== EstadoRMA.EN_DIAGNOSTICO &&
        caso.estado !== EstadoRMA.ENVIADO_PROVEEDOR
      ) {
        throw new Error(
          "El caso debe estar en EN_DIAGNOSTICO o ENVIADO_PROVEEDOR para resolver por reemplazo."
        );
      }

      const reemplazo = await tx.unidadFisica.findFirst({
        where: {
          OR: [
            { numeroSerie: codigoReemplazo },
            { imei1: codigoReemplazo },
            { imei2: codigoReemplazo },
          ],
        },
        select: {
          id: true,
          numeroSerie: true,
          productoId: true,
          estado: true,
        },
      });

      if (!reemplazo) {
        throw new Error(
          `No existe ninguna unidad de reemplazo con código ${codigoReemplazo}.`
        );
      }

      if (reemplazo.id === caso.unidadFisicaId) {
        throw new Error(
          "La unidad de reemplazo debe ser distinta a la unidad defectuosa."
        );
      }

      if (reemplazo.estado !== EstadoUnidad.DISPONIBLE) {
        throw new Error(
          `La unidad ${reemplazo.numeroSerie} debe estar DISPONIBLE (actual: ${reemplazo.estado}).`
        );
      }

      if (reemplazo.productoId !== caso.unidadFisica.productoId) {
        throw new Error(
          "La unidad de reemplazo debe corresponder al mismo SKU del equipo original."
        );
      }

      const now = new Date();
      const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;
      const minGarantia = new Date(now.getTime() + ninetyDaysMs);
      const originalGarantia = caso.unidadFisica.fechaFinGarantiaCliente;
      const nuevaGarantiaCliente =
        originalGarantia && originalGarantia > minGarantia
          ? originalGarantia
          : minGarantia;

      // 1. Dar de baja automática a la unidad defectuosa
      const updDef = await tx.unidadFisica.updateMany({
        where: {
          id: caso.unidadFisicaId,
          estado: {
            in: [EstadoUnidad.EN_RMA_CLIENTE, EstadoUnidad.EN_RMA_PROVEEDOR],
          },
        },
        data: { estado: EstadoUnidad.BAJA, ubicacionId: null },
      });
      if (updDef.count !== 1) {
        throw new Error("La unidad defectuosa ya no está en estado RMA.");
      }

      await tx.historialMovimiento.create({
        data: {
          unidadFisicaId: caso.unidadFisicaId,
          usuarioId: actor.id,
          accion: "BAJA_RMA",
          estadoAnterior: caso.unidadFisica.estado,
          estadoNuevo: EstadoUnidad.BAJA,
          referencia: caso.codigo,
          notas: `Reemplazada por ${reemplazo.numeroSerie}`,
        },
      });

      // 2. Entregar unidad de reemplazo al cliente
      const updRemp = await tx.unidadFisica.updateMany({
        where: {
          id: reemplazo.id,
          estado: EstadoUnidad.DISPONIBLE,
        },
        data: {
          estado: EstadoUnidad.DESPACHADO,
          ubicacionId: null,
          pedidoVentaId: caso.unidadFisica.pedidoVentaId,
          fechaDespacho: now,
          fechaFinGarantiaCliente: nuevaGarantiaCliente,
        },
      });
      if (updRemp.count !== 1) {
        throw new Error(
          "Conflicto de concurrencia al asignar la unidad de reemplazo."
        );
      }

      await tx.historialMovimiento.create({
        data: {
          unidadFisicaId: reemplazo.id,
          usuarioId: actor.id,
          accion: "REEMPLAZO_RMA",
          estadoAnterior: EstadoUnidad.DISPONIBLE,
          estadoNuevo: EstadoUnidad.DESPACHADO,
          referencia: caso.codigo,
          notas: `Entrega de reemplazo por caso ${caso.codigo}`,
        },
      });

      const updCaso = await tx.casoRMA.updateMany({
        where: {
          id: caso.id,
          estado: {
            in: [EstadoRMA.EN_DIAGNOSTICO, EstadoRMA.ENVIADO_PROVEEDOR],
          },
        },
        data: {
          estado: EstadoRMA.RESUELTO_REEMPLAZO,
          unidadReemplazoId: reemplazo.id,
          resolucionNotas,
          fechaCierre: now,
          fechaEntregaCliente: now,
        },
      });
      if (updCaso.count !== 1) {
        throw new Error("El caso RMA cambió de estado concurrentemente.");
      }

      await registrarAuditoriaSistema({
        usuarioId: actor.id,
        rol: actor.rol,
        modulo: "RMA",
        accion: "CIERRE_RMA_REEMPLAZO",
        entidad: "CasoRMA",
        entidadId: caso.id,
        detalleJson: {
          codigo: caso.codigo,
          serieBaja: caso.unidadFisica.numeroSerie,
          serieReemplazo: reemplazo.numeroSerie,
          resolucionNotas,
        },
        tx,
      });

      return { id: caso.id, codigo: caso.codigo };
    });

    revalidateRmaPaths();
    return {
      ok: true,
      data: updated,
      message: `Caso ${updated.codigo} resuelto con reemplazo físico.`,
    };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo resolver el caso por reemplazo.");
  }
}
