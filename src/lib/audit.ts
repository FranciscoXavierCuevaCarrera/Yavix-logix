import type { LogAuditoriaSistema, Prisma, Rol } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type ModuloAuditoria =
  | "REPORTES"
  | "USUARIOS"
  | "CATALOGO"
  | "INVENTARIO"
  | "SEGURIDAD_LOPDP"
  | (string & {});

export type AccionAuditoria =
  | "EXPORTAR_REPORTE"
  | "CAMBIO_ROL"
  | "DESACTIVAR_USUARIO"
  | "CREAR_USUARIO"
  | "CAMBIO_COSTO_PRECIO"
  | "BAJA_MANUAL"
  | "ANONIMIZAR_PII"
  | (string & {});

export interface RegistrarAuditoriaInput {
  usuarioId: string;
  rol: Rol;
  modulo: ModuloAuditoria;
  accion: AccionAuditoria;
  entidad?: string;
  entidadId?: string;
  detalleJson?: Prisma.InputJsonValue;
  tx?: Prisma.TransactionClient;
}

/**
 * Inserta un registro inmutable en `LogAuditoriaSistema`.
 * Acepta opcionalmente un cliente transaccional `tx` de Prisma.
 */
export async function registrarAuditoriaSistema(
  input: RegistrarAuditoriaInput
): Promise<LogAuditoriaSistema> {
  const client = input.tx ?? prisma;

  return client.logAuditoriaSistema.create({
    data: {
      usuarioId: input.usuarioId,
      rol: input.rol,
      modulo: input.modulo,
      accion: input.accion,
      entidad: input.entidad ?? null,
      entidadId: input.entidadId ?? null,
      detalleJson: input.detalleJson,
    },
  });
}
