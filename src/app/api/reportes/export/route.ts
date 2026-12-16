import { Rol } from "@prisma/client";
import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { registrarAuditoriaSistema } from "@/lib/audit";
import { AuthGuardError, requireAuth } from "@/lib/auth-guard";
import { renderReportePdfBuffer } from "@/lib/pdf/reporte-pdf";
import { puedeVerCostos } from "@/lib/permissions";
import { filterReporteRows, queryReportesData } from "@/lib/queries/reportes";

const exportRequestSchema = z.object({
  reporteId: z.enum(["R1", "R2", "R3", "R4", "R5"]),
  formato: z.enum(["XLSX", "PDF"]),
  q: z.string().trim().max(150).optional(),
  desde: z.string().trim().max(20).optional(),
  hasta: z.string().trim().max(20).optional(),
  filtros: z.record(z.string(), z.string()).optional(),
});

function formatFilterSummary(params: z.infer<typeof exportRequestSchema>): string {
  const parts: string[] = [];
  if (params.q) parts.push(`busqueda="${params.q}"`);
  if (params.desde) parts.push(`desde=${params.desde}`);
  if (params.hasta) parts.push(`hasta=${params.hasta}`);
  if (params.filtros) {
    for (const [k, v] of Object.entries(params.filtros)) {
      if (v) parts.push(`${k}=${v}`);
    }
  }
  return parts.length > 0 ? parts.join(", ") : "Ninguno";
}

export async function POST(request: Request): Promise<Response> {
  try {
    const actor = await requireAuth([Rol.GERENTE]);
    const rawBody: unknown = await request.json();
    const parsed = exportRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Parámetros de exportación inválidos.",
        },
        { status: 400 }
      );
    }

    const params = parsed.data;
    const canViewCosts = puedeVerCostos(actor.rol);
    const reportes = await queryReportesData({
      rol: actor.rol,
      bodegaId: actor.bodegaId,
    });

    const reporte = reportes.find((r) => r.id === params.reporteId);
    if (!reporte) {
      return NextResponse.json(
        { error: "Reporte solicitado no encontrado." },
        { status: 404 }
      );
    }

    const filas = filterReporteRows(reporte, {
      q: params.q,
      desde: params.desde,
      hasta: params.hasta,
      filtros: params.filtros,
    });

    const resumenFiltros = formatFilterSummary(params);
    const fechaGeneracion = new Date().toLocaleString("es-EC");
    const dateSlug = new Date().toISOString().slice(0, 10);

    await registrarAuditoriaSistema({
      usuarioId: actor.id,
      rol: actor.rol,
      modulo: "REPORTES",
      accion: "EXPORTAR_REPORTE",
      entidad: "Reporte",
      entidadId: reporte.id,
      detalleJson: {
        reporteId: reporte.id,
        formato: params.formato,
        filtros: params.filtros ?? {},
        busqueda: params.q ?? null,
        desde: params.desde ?? null,
        hasta: params.hasta ?? null,
        incluyeCostos: canViewCosts,
        totalFilas: filas.length,
      },
    });

    if (params.formato === "XLSX") {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "Yavix-Logix";
      workbook.created = new Date();

      const sheet = workbook.addWorksheet(reporte.id);
      const colCount = Math.max(1, reporte.columnas.length);

      sheet.mergeCells(1, 1, 1, colCount);
      const titleCell = sheet.getCell(1, 1);
      titleCell.value = `YAVIX-LOGIX · ${reporte.id}: ${reporte.titulo}`;
      titleCell.font = { bold: true, size: 13, color: { argb: "FF0F172A" } };

      sheet.mergeCells(2, 1, 2, colCount);
      const metaCell = sheet.getCell(2, 1);
      metaCell.value = `Generado por: ${actor.nombre} (${actor.rol}) | Fecha: ${fechaGeneracion} | Filtros: ${resumenFiltros}`;
      metaCell.font = { size: 10, color: { argb: "FF475569" } };

      const headerRow = sheet.getRow(4);
      reporte.columnas.forEach((col, idx) => {
        const cell = headerRow.getCell(idx + 1);
        cell.value = col.titulo;
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF0F172A" },
        };
        cell.alignment = {
          horizontal: col.derecha ? "right" : "left",
          vertical: "middle",
        };
      });
      headerRow.height = 22;

      filas.forEach((fila, rowIdx) => {
        const row = sheet.getRow(5 + rowIdx);
        reporte.columnas.forEach((col, colIdx) => {
          const val = fila[col.clave];
          const cell = row.getCell(colIdx + 1);
          cell.value =
            typeof val === "number" || typeof val === "string"
              ? val
              : String(val ?? "—");
          cell.alignment = {
            horizontal: col.derecha ? "right" : "left",
            vertical: "middle",
          };
          if (col.codigo) {
            cell.font = { name: "Consolas", size: 10 };
          }
        });
      });

      reporte.columnas.forEach((col, idx) => {
        const column = sheet.getColumn(idx + 1);
        let maxLen = col.titulo.length + 4;
        for (const fila of filas.slice(0, 100)) {
          const len = String(fila[col.clave] ?? "").length + 2;
          if (len > maxLen) maxLen = len;
        }
        column.width = Math.min(Math.max(maxLen, 12), 42);
      });

      const buffer = await workbook.xlsx.writeBuffer();
      return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="yavix-${reporte.id}-${dateSlug}.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const pdfBuffer = await renderReportePdfBuffer({
      reporteId: reporte.id,
      titulo: reporte.titulo,
      descripcion: reporte.descripcion,
      columnas: reporte.columnas,
      filas,
      generadoPor: `${actor.nombre} (${actor.rol})`,
      fechaGeneracion,
      resumenFiltros,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="yavix-${reporte.id}-${dateSlug}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: unknown) {
    if (error instanceof AuthGuardError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "No se pudo generar la exportación del reporte." },
      { status: 500 }
    );
  }
}
