export type ReporteId = "R1" | "R2" | "R3" | "R4" | "R5";
export type ReporteValor = string | number | boolean;

export type ReporteFila = Record<string, ReporteValor> & {
  _fecha: string;
};

export interface ReporteColumna {
  clave: string;
  titulo: string;
  codigo?: boolean;
  derecha?: boolean;
}

export interface ReporteFiltro {
  clave: string;
  etiqueta: string;
  opciones: { valor: string; etiqueta: string }[];
}

export interface ReporteDefinition {
  id: ReporteId;
  titulo: string;
  descripcion: string;
  columnas: ReporteColumna[];
  filtros: ReporteFiltro[];
  mostrarFechas?: boolean;
  datos: ReporteFila[];
}

export interface ReporteFilterParams {
  q?: string;
  desde?: string;
  hasta?: string;
  filtros?: Record<string, string>;
}

export function filterReporteRows(
  reporte: ReporteDefinition,
  params: ReporteFilterParams
): ReporteFila[] {
  const busqueda = (params.q ?? "").trim().toLowerCase();
  const desde = params.desde ?? "";
  const hasta = params.hasta ?? "";
  const filtros = params.filtros ?? {};

  return reporte.datos.filter((fila) => {
    const textoFila = Object.entries(fila)
      .filter(([clave]) => !clave.startsWith("_"))
      .map(([, valor]) => String(valor))
      .join(" ")
      .toLowerCase();

    const coincideBusqueda = !busqueda || textoFila.includes(busqueda);
    const coincideFiltros = reporte.filtros.every((filtro) => {
      const valorSeleccionado = filtros[filtro.clave];
      return (
        !valorSeleccionado ||
        String(fila[filtro.clave] ?? "") === valorSeleccionado
      );
    });

    const coincideDesde =
      !reporte.mostrarFechas || !desde || fila._fecha >= desde;
    const coincideHasta =
      !reporte.mostrarFechas || !hasta || fila._fecha <= hasta;

    return (
      coincideBusqueda &&
      coincideFiltros &&
      coincideDesde &&
      coincideHasta
    );
  });
}
