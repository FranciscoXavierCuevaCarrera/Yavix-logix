"use client";

import { BarChart3, FileSpreadsheet, FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { EstadoChip, type EstadoChipValor } from "@/components/shared/estado_chip";
import { Button } from "@/components/ui/button";
import {
  filterReporteRows,
  type ReporteDefinition,
  type ReporteId,
} from "@/lib/reportes-shared";

export type { ReporteDefinition, ReporteId };
export type {
  ReporteColumna,
  ReporteFila,
  ReporteFiltro,
} from "@/lib/reportes-shared";

const ESTADOS_CONOCIDOS = new Set<string>([
  "BORRADOR",
  "PENDIENTE",
  "APROBADA",
  "PARCIAL",
  "COMPLETADA",
  "CERRADA_PARCIAL",
  "CANCELADA",
  "PENDIENTE_DESPACHO",
  "EN_PREPARACION",
  "DESPACHADO",
  "CANCELADO",
  "RECIBIDO_CLIENTE",
  "EN_DIAGNOSTICO",
  "ENVIADO_PROVEEDOR",
  "RESUELTO_REEMPLAZO",
  "RESUELTO_NOTA_CREDITO",
  "RECHAZADO",
]);

export default function ReportesClient({
  reportes,
  canViewCosts,
}: {
  reportes: ReporteDefinition[];
  canViewCosts: boolean;
}) {
  const [seleccionado, setSeleccionado] = useState<ReporteId>("R1");
  const [busqueda, setBusqueda] = useState("");
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [pagina, setPagina] = useState(1);
  const [exportingFormat, setExportingFormat] = useState<
    "XLSX" | "PDF" | null
  >(null);
  const [exportFeedback, setExportFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const reporte =
    reportes.find((item) => item.id === seleccionado) ?? reportes[0];

  const datosFiltrados = useMemo(
    () =>
      filterReporteRows(reporte, {
        q: busqueda,
        desde,
        hasta,
        filtros,
      }),
    [reporte, busqueda, filtros, desde, hasta]
  );

  const filasPorPagina = 12;
  const totalPaginas = Math.max(
    1,
    Math.ceil(datosFiltrados.length / filasPorPagina)
  );
  const filasVisibles = datosFiltrados.slice(
    (pagina - 1) * filasPorPagina,
    pagina * filasPorPagina
  );

  function cambiarReporte(id: ReporteId) {
    setSeleccionado(id);
    setBusqueda("");
    setFiltros({});
    setDesde("");
    setHasta("");
    setPagina(1);
    setExportFeedback(null);
  }

  function limpiarFiltros() {
    setBusqueda("");
    setFiltros({});
    setDesde("");
    setHasta("");
    setPagina(1);
  }

  async function descargarReporte(formato: "XLSX" | "PDF") {
    setExportingFormat(formato);
    setExportFeedback(null);

    try {
      const response = await fetch("/api/reportes/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reporteId: reporte.id,
          formato,
          q: busqueda.trim() || undefined,
          desde: desde || undefined,
          hasta: hasta || undefined,
          filtros,
        }),
      });

      if (!response.ok) {
        const errBody = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          errBody?.error ?? `No se pudo generar el archivo ${formato}.`
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const ext = formato === "XLSX" ? "xlsx" : "pdf";
      const a = document.createElement("a");
      a.href = url;
      a.download = `yavix-${reporte.id}-${new Date().toISOString().slice(0, 10)}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);

      setExportFeedback({
        type: "success",
        text: `Reporte ${reporte.id} exportado en .${ext} y auditado en LogAuditoriaSistema.`,
      });
    } catch (error: unknown) {
      setExportFeedback({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : `Error al exportar en formato ${formato}.`,
      });
    } finally {
      setExportingFormat(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <BarChart3 className="size-4 text-slate-700" />
            Centro Gerencial en Tiempo Real
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Reportes Gerenciales
          </h1>
          <p className="text-sm text-slate-600">
            Agregaciones en vivo sobre PostgreSQL ({canViewCosts ? "con valoración financiera" : "sin costos"}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={exportingFormat !== null}
            onClick={() => void descargarReporte("XLSX")}
            className="min-h-11 gap-2 border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="size-4" />
            {exportingFormat === "XLSX"
              ? "Generando .xlsx..."
              : `Exportar .xlsx (${reporte.id})`}
          </Button>

          <Button
            type="button"
            disabled={exportingFormat !== null}
            onClick={() => void descargarReporte("PDF")}
            className="min-h-11 gap-2 bg-slate-900 text-white hover:bg-slate-800"
          >
            <FileText className="size-4" />
            {exportingFormat === "PDF"
              ? "Generando .pdf..."
              : `Exportar .pdf (${reporte.id})`}
          </Button>
        </div>
      </div>

      {exportFeedback ? (
        <div
          role={exportFeedback.type === "error" ? "alert" : "status"}
          className={
            exportFeedback.type === "error"
              ? "rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
              : "rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
          }
        >
          {exportFeedback.text}
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-5">
        {reportes.map((item) => {
          const activo = item.id === reporte.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => cambiarReporte(item.id)}
              className={`min-h-11 rounded-xl border p-4 text-left transition ${
                activo
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <div className="font-mono text-xs font-semibold tabular-nums">
                {item.id}
              </div>
              <div className="mt-1 text-sm font-medium">{item.titulo}</div>
            </button>
          );
        })}
      </div>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {reporte.id} — {reporte.titulo}
            </h2>
            <p className="text-sm text-slate-600">{reporte.descripcion}</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700 tabular-nums">
            {datosFiltrados.length} registros
          </span>
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <label className="flex min-w-52 flex-1 flex-col gap-1 text-xs font-medium text-slate-700">
            Buscar
            <input
              type="search"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagina(1);
              }}
              placeholder="Filtrar por texto, SKU, serie o código..."
              className="min-h-11 rounded-md border border-slate-300 bg-white px-3 text-sm font-normal"
            />
          </label>

          {reporte.filtros.map((filtro) => (
            <label
              key={filtro.clave}
              className="flex flex-col gap-1 text-xs font-medium text-slate-700"
            >
              {filtro.etiqueta}
              <select
                value={filtros[filtro.clave] ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setFiltros((prev) => ({ ...prev, [filtro.clave]: val }));
                  setPagina(1);
                }}
                className="min-h-11 rounded-md border border-slate-300 bg-white px-3 text-sm font-normal"
              >
                <option value="">Todos</option>
                {filtro.opciones.map((op) => (
                  <option key={op.valor} value={op.valor}>
                    {op.etiqueta}
                  </option>
                ))}
              </select>
            </label>
          ))}

          {reporte.mostrarFechas ? (
            <>
              <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                Desde
                <input
                  type="date"
                  value={desde}
                  onChange={(e) => {
                    setDesde(e.target.value);
                    setPagina(1);
                  }}
                  className="min-h-11 rounded-md border border-slate-300 bg-white px-2 text-sm font-normal"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                Hasta
                <input
                  type="date"
                  value={hasta}
                  onChange={(e) => {
                    setHasta(e.target.value);
                    setPagina(1);
                  }}
                  className="min-h-11 rounded-md border border-slate-300 bg-white px-2 text-sm font-normal"
                />
              </label>
            </>
          ) : null}

          <button
            type="button"
            onClick={limpiarFiltros}
            className="min-h-11 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Limpiar filtros
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full min-w-max text-left text-sm">
            <thead className="bg-slate-100 text-xs uppercase text-slate-600">
              <tr>
                {reporte.columnas.map((columna) => (
                  <th
                    key={columna.clave}
                    className={`whitespace-nowrap px-3 py-3 font-semibold ${
                      columna.derecha ? "text-right" : ""
                    }`}
                  >
                    {columna.titulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filasVisibles.length === 0 ? (
                <tr>
                  <td
                    colSpan={reporte.columnas.length}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    No se encontraron resultados.
                  </td>
                </tr>
              ) : (
                filasVisibles.map((fila, indice) => (
                  <tr
                    key={`${seleccionado}-${indice}`}
                    className="hover:bg-slate-50"
                  >
                    {reporte.columnas.map((columna) => {
                      const valor = fila[columna.clave];
                      return (
                        <td
                          key={columna.clave}
                          className={`whitespace-nowrap px-3 py-3 text-slate-700 ${
                            columna.codigo ? "font-mono tabular-nums" : ""
                          } ${
                            columna.derecha ? "text-right tabular-nums" : ""
                          }`}
                        >
                          {columna.clave === "estado" &&
                          typeof valor === "string" &&
                          ESTADOS_CONOCIDOS.has(valor) ? (
                            <EstadoChip estado={valor as EstadoChipValor} />
                          ) : columna.clave === "estadoAlerta" ? (
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                valor === "Stock bajo"
                                  ? "border-amber-200 bg-amber-100 text-amber-800"
                                  : "border-emerald-200 bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {String(valor ?? "—")}
                            </span>
                          ) : (
                            String(valor ?? "—")
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span>
            {datosFiltrados.length} resultados · Página {pagina} de{" "}
            {totalPaginas}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagina <= 1}
              onClick={() => setPagina((a) => a - 1)}
              className="min-h-11 rounded-md border border-slate-300 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              type="button"
              disabled={pagina >= totalPaginas}
              onClick={() => setPagina((a) => a + 1)}
              className="min-h-11 rounded-md border border-slate-300 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Siguiente
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
