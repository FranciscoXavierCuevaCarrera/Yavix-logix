"use server";

import { Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { type ActionResult, toActionError } from "@/lib/action-result";
import { registrarAuditoriaSistema } from "@/lib/audit";
import { requireAuth } from "@/lib/auth-guard";

const exportAuditSchema = z.object({
  reporteId: z.enum(["R1", "R2", "R3", "R4", "R5"]),
  formato: z.enum(["CSV", "XLSX", "PDF"]).default("CSV"),
  totalFilas: z.number().int().min(0),
});

export async function registrarExportacionReporteAction(
  input: z.input<typeof exportAuditSchema>
): Promise<ActionResult<{ ok: true }>> {
  try {
    const actor = await requireAuth([Rol.GERENTE]);
    const parsed = exportAuditSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Parámetros de exportación inválidos." };
    }

    await registrarAuditoriaSistema({
      usuarioId: actor.id,
      rol: actor.rol,
      modulo: "REPORTES",
      accion: "EXPORTAR_REPORTE",
      entidad: "Reporte",
      entidadId: parsed.data.reporteId,
      detalleJson: {
        reporteId: parsed.data.reporteId,
        formato: parsed.data.formato,
        totalFilas: parsed.data.totalFilas,
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/auditoria");
    return { ok: true, data: { ok: true } };
  } catch (error: unknown) {
    return toActionError(error, "No se pudo registrar la exportación.");
  }
}
