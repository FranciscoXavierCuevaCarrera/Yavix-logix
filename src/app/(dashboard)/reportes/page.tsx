
"use client";

import { useMemo, useState } from "react";
import { useRol } from "@/lib/rol-context";

type ReporteId = "R1" | "R2" | "R3" | "R4" | "R5";
type Valor = string | number;

type Fila = Record<string, Valor> & {
  _fecha: string;
  _filtro: string;
};

type Reporte = {
  id: ReporteId;
  titulo: string;
  descripcion: string;
  columnas: { clave: string; titulo: string; codigo?: boolean; derecha?: boolean }[];
  filtroLabel: string;
  filtroOpciones: string[];
  datos: Fila[];
};

const reportes: Reporte[] = [
  {
    id: "R1",
    titulo: "Inventario Valorizado y Stock por Bodega",
    descripcion: "Existencias, disponibilidad y valoración del inventario.",
    filtroLabel: "Categoría",
    filtroOpciones: ["Equipos", "Accesorios"],
    columnas: [
      { clave: "sku", titulo: "SKU", codigo: true },
      { clave: "nombre", titulo: "Producto" },
      { clave: "marca", titulo: "Marca" },
      { clave: "tipo", titulo: "Tipo" },
      { clave: "bodega", titulo: "Bodega" },
      { clave: "stockDisponible", titulo: "Disponible", derecha: true },
      { clave: "stockReservado", titulo: "Reservado", derecha: true },
      { clave: "stockEnTransito", titulo: "En tránsito", derecha: true },
      { clave: "stockMinimo", titulo: "Stock mínimo", derecha: true },
      { clave: "estadoAlerta", titulo: "Alerta" },
      { clave: "costoUnitarioRef", titulo: "Costo unitario", derecha: true },
      { clave: "valorTotal", titulo: "Valor total", derecha: true },
    ],
    datos: [
      {
        sku: "SKU-001", nombre: "Laptop empresarial", marca: "Lenovo",
        tipo: "Serializado", bodega: "BOD-UIO-01", stockDisponible: 12,
        stockReservado: 2, stockEnTransito: 1, stockMinimo: 5,
        estadoAlerta: "Normal", costoUnitarioRef: "$650.00",
        valorTotal: "$9,750.00", _fecha: "2026-12-10", _filtro: "Equipos",
      },
      {
        sku: "SKU-002", nombre: "Mouse inalámbrico", marca: "Logitech",
        tipo: "Accesorio", bodega: "BOD-GYE-01", stockDisponible: 3,
        stockReservado: 1, stockEnTransito: 0, stockMinimo: 10,
        estadoAlerta: "Stock bajo", costoUnitarioRef: "$12.00",
        valorTotal: "$48.00", _fecha: "2026-12-09", _filtro: "Accesorios",
      },
    ],
  },
  {
    id: "R2",
    titulo: "Compras, Recepciones y Cumplimiento de Proveedores",
    descripcion: "Seguimiento de órdenes de compra y recepciones.",
    filtroLabel: "Estado",
    filtroOpciones: ["APROBADA", "PARCIAL", "COMPLETADA", "CERRADA_PARCIAL"],
    columnas: [
      { clave: "codigoOC", titulo: "Código OC", codigo: true },
      { clave: "fechaCreacion", titulo: "Fecha" },
      { clave: "proveedor", titulo: "Proveedor" },
      { clave: "bodegaDestino", titulo: "Bodega destino" },
      { clave: "estado", titulo: "Estado" },
      { clave: "unidadesOrdenadas", titulo: "Ordenadas", derecha: true },
      { clave: "unidadesRecibidas", titulo: "Recibidas", derecha: true },
      { clave: "porcentajeCumplimiento", titulo: "Cumplimiento", derecha: true },
      { clave: "montoTotalOrdenado", titulo: "Monto ordenado", derecha: true },
      { clave: "montoRecibido", titulo: "Monto recibido", derecha: true },
    ],
    datos: [
      {
        codigoOC: "OC-2026-0001", fechaCreacion: "2026-12-08",
        proveedor: "TecnoDistribuciones", bodegaDestino: "BOD-UIO-01",
        estado: "COMPLETADA", unidadesOrdenadas: 20, unidadesRecibidas: 20,
        porcentajeCumplimiento: "100%", montoTotalOrdenado: "$8,500.00",
        montoRecibido: "$8,500.00", _fecha: "2026-12-08", _filtro: "COMPLETADA",
      },
      {
        codigoOC: "OC-2026-0002", fechaCreacion: "2026-12-10",
        proveedor: "Importadora Andina", bodegaDestino: "BOD-GYE-01",
        estado: "PARCIAL", unidadesOrdenadas: 15, unidadesRecibidas: 8,
        porcentajeCumplimiento: "53%", montoTotalOrdenado: "$4,200.00",
        montoRecibido: "$2,240.00", _fecha: "2026-12-10", _filtro: "PARCIAL",
      },
    ],
  },
  {
    id: "R3",
    titulo: "Despachos, Ventas y SLA de Preparación",
    descripcion: "Tiempos de preparación, despachos y márgenes de venta.",
    filtroLabel: "Transportista",
    filtroOpciones: ["Servientrega", "Tramaco"],
    columnas: [
      { clave: "codigoPedido", titulo: "Pedido", codigo: true },
      { clave: "fechaCreacion", titulo: "Creación" },
      { clave: "fechaInicioPreparacion", titulo: "Inicio preparación" },
      { clave: "fechaDespacho", titulo: "Despacho" },
      { clave: "tiempoPreparacionMinutos", titulo: "Preparación (min)", derecha: true },
      { clave: "tiempoTotalHoras", titulo: "Total (h)", derecha: true },
      { clave: "bodega", titulo: "Bodega" },
      { clave: "operadorResponsable", titulo: "Responsable" },
      { clave: "transportista", titulo: "Transportista" },
      { clave: "guiaEnvio", titulo: "Guía", codigo: true },
      { clave: "totalUnidades", titulo: "Unidades", derecha: true },
      { clave: "montoVenta", titulo: "Venta", derecha: true },
      { clave: "costoMercaderia", titulo: "Costo", derecha: true },
      { clave: "margenBruto", titulo: "Margen", derecha: true },
    ],
    datos: [
      {
        codigoPedido: "PED-2026-0001", fechaCreacion: "2026-12-09",
        fechaInicioPreparacion: "2026-12-09", fechaDespacho: "2026-12-09",
        tiempoPreparacionMinutos: 35, tiempoTotalHoras: 2,
        bodega: "BOD-UIO-01", operadorResponsable: "Operador 01",
        transportista: "Servientrega", guiaEnvio: "GUIA-001",
        totalUnidades: 3, montoVenta: "$2,100.00",
        costoMercaderia: "$1,500.00", margenBruto: "$600.00",
        _fecha: "2026-12-09", _filtro: "Servientrega",
      },
      {
        codigoPedido: "PED-2026-0002", fechaCreacion: "2026-12-10",
        fechaInicioPreparacion: "2026-12-10", fechaDespacho: "2026-12-10",
        tiempoPreparacionMinutos: 50, tiempoTotalHoras: 3,
        bodega: "BOD-GYE-01", operadorResponsable: "Operador 02",
        transportista: "Tramaco", guiaEnvio: "GUIA-002",
        totalUnidades: 2, montoVenta: "$950.00",
        costoMercaderia: "$700.00", margenBruto: "$250.00",
        _fecha: "2026-12-10", _filtro: "Tramaco",
      },
    ],
  },
  {
    id: "R4",
    titulo: "Garantías, Tasas de Falla y RMA a Proveedor",
    descripcion: "Casos RMA, vigencia de garantías y tiempos de resolución.",
    filtroLabel: "Estado RMA",
    filtroOpciones: ["RECIBIDO_CLIENTE", "EN_DIAGNOSTICO", "ENVIADO_PROVEEDOR", "RESUELTO_REEMPLAZO", "RECHAZADO"],
    columnas: [
      { clave: "codigoRMA", titulo: "Código RMA", codigo: true },
      { clave: "numeroSerie", titulo: "Número de serie", codigo: true },
      { clave: "sku", titulo: "SKU", codigo: true },
      { clave: "marca", titulo: "Marca" },
      { clave: "proveedor", titulo: "Proveedor" },
      { clave: "estado", titulo: "Estado" },
      { clave: "garantiaClienteVigente", titulo: "Garantía cliente" },
      { clave: "garantiaProveedorVigente", titulo: "Garantía proveedor" },
      { clave: "fechaIngreso", titulo: "Ingreso" },
      { clave: "fechaEnvioProveedor", titulo: "Envío proveedor" },
      { clave: "fechaCierre", titulo: "Cierre" },
      { clave: "fechaEntregaCliente", titulo: "Entrega cliente" },
      { clave: "diasEnProceso", titulo: "Días en proceso", derecha: true },
    ],
    datos: [
      {
        codigoRMA: "RMA-2026-0001", numeroSerie: "SN-001",
        sku: "SKU-001", marca: "Lenovo", proveedor: "TecnoDistribuciones",
        estado: "EN_DIAGNOSTICO", garantiaClienteVigente: "Sí",
        garantiaProveedorVigente: "Sí", fechaIngreso: "2026-12-08",
        fechaEnvioProveedor: "—", fechaCierre: "—",
        fechaEntregaCliente: "—", diasEnProceso: 2,
        _fecha: "2026-12-08", _filtro: "EN_DIAGNOSTICO",
      },
      {
        codigoRMA: "RMA-2026-0002", numeroSerie: "SN-002",
        sku: "SKU-002", marca: "Logitech", proveedor: "Importadora Andina",
        estado: "ENVIADO_PROVEEDOR", garantiaClienteVigente: "Sí",
        garantiaProveedorVigente: "Sí", fechaIngreso: "2026-12-05",
        fechaEnvioProveedor: "2026-12-07", fechaCierre: "—",
        fechaEntregaCliente: "—", diasEnProceso: 5,
        _fecha: "2026-12-05", _filtro: "ENVIADO_PROVEEDOR",
      },
    ],
  },
  {
    id: "R5",
    titulo: "Auditoría de Movimientos y Trazabilidad Completa",
    descripcion: "Historial de movimientos y eventos registrados en el sistema.",
    filtroLabel: "Tipo de registro",
    filtroOpciones: ["Seriales", "Accesorios", "Sistema"],
    columnas: [
      { clave: "fecha", titulo: "Fecha" },
      { clave: "numeroSerie", titulo: "Número de serie", codigo: true },
      { clave: "sku", titulo: "SKU", codigo: true },
      { clave: "usuario", titulo: "Usuario" },
      { clave: "accion", titulo: "Acción" },
      { clave: "tipoLog", titulo: "Tipo de registro" },
      { clave: "detalle", titulo: "Detalle" },
    ],
    datos: [
      {
        fecha: "2026-12-10", numeroSerie: "SN-001",
        sku: "SKU-001", usuario: "ADMIN",
        accion: "CAMBIO_ESTADO", tipoLog: "Seriales",
        detalle: "Cambio de estado de unidad",
        _fecha: "2026-12-10", _filtro: "Seriales",
      },
      {
        fecha: "2026-12-11", numeroSerie: "—",
        sku: "SKU-002", usuario: "GERENTE",
        accion: "EXPORTAR_REPORTE", tipoLog: "Sistema",
        detalle: "Exportación de reporte registrada (demo)",
        _fecha: "2026-12-11", _filtro: "Sistema",
      },
    ],
  },
];

export default function ReportesPage() {
  const rol = useRol();
  const [seleccionado, setSeleccionado] = useState<ReporteId>("R1");
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [pagina, setPagina] = useState(1);

  const reporte = reportes.find((item) => item.id === seleccionado)!;

  const datosFiltrados = useMemo(() => {
    return reporte.datos.filter((fila) => {
      const coincideBusqueda = Object.values(fila)
        .join(" ")
        .toLowerCase()
        .includes(busqueda.toLowerCase());

      const coincideFiltro = !filtro || fila._filtro === filtro;
      const coincideDesde = !desde || fila._fecha >= desde;
      const coincideHasta = !hasta || fila._fecha <= hasta;

      return coincideBusqueda && coincideFiltro && coincideDesde && coincideHasta;
    });
  }, [reporte, busqueda, filtro, desde, hasta]);

  const filasPorPagina = 8;
  const totalPaginas = Math.max(1, Math.ceil(datosFiltrados.length / filasPorPagina));
  const filasVisibles = datosFiltrados.slice(
    (pagina - 1) * filasPorPagina,
    pagina * filasPorPagina
  );

  function cambiarReporte(id: ReporteId) {
    setSeleccionado(id);
    setBusqueda("");
    setFiltro("");
    setDesde("");
    setHasta("");
    setPagina(1);
  }

  if (rol !== "GERENTE") {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6">
        <h1 className="text-lg font-semibold text-rose-800">Acceso restringido</h1>
        <p className="mt-1 text-sm text-rose-700">
          El módulo de reportes está disponible únicamente para el rol GERENTE.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Reportes gerenciales</h1>
        <p className="mt-1 text-sm text-slate-600">
          Consulta y previsualiza la información de gestión del sistema.
        </p>
      </div>

      <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Datos de demostración (MOCK). La conexión con el backend y las exportaciones
        estarán disponibles posteriormente.
      </div>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {reportes.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => cambiarReporte(item.id)}
            className={`rounded-lg border p-4 text-left transition-colors ${
              seleccionado === item.id
                ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500"
                : "border-slate-200 bg-white hover:border-indigo-300"
            }`}
          >
            <span className="text-xs font-semibold text-indigo-600">{item.id}</span>
            <h2 className="mt-2 text-sm font-semibold text-slate-900">{item.titulo}</h2>
            <p className="mt-1 text-xs text-slate-600">{item.descripcion}</p>
          </button>
        ))}
      </section>

      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{reporte.titulo}</h2>
            <p className="text-xs text-slate-500">Vista previa · Información MOCK</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled
              title="Exportación pendiente de conexión con el backend"
              className="cursor-not-allowed rounded-md border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-400"
            >
              Exportar Excel (Pendiente)
            </button>
            <button
              type="button"
              disabled
              title="Exportación pendiente de conexión con el backend"
              className="cursor-not-allowed rounded-md border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-400"
            >
              Exportar PDF (Pendiente)
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-md bg-slate-50 p-3 lg:flex-row lg:items-end">
          <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs font-medium text-slate-700">
            Buscar
            <input
              value={busqueda}
              onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }}
              placeholder="Buscar en los resultados..."
              className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm font-normal outline-none focus:border-indigo-500"
            />
          </label>

          <label className="flex min-w-40 flex-col gap-1 text-xs font-medium text-slate-700">
            {reporte.filtroLabel}
            <select
              value={filtro}
              onChange={(e) => { setFiltro(e.target.value); setPagina(1); }}
              className="h-9 rounded-md border border-slate-300 bg-white px-3 text-sm font-normal outline-none focus:border-indigo-500"
            >
              <option value="">Todos</option>
              {reporte.filtroOpciones.map((opcion) => (
                <option key={opcion} value={opcion}>{opcion}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
            Desde
            <input
              type="date"
              value={desde}
              onChange={(e) => { setDesde(e.target.value); setPagina(1); }}
              className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm font-normal"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
            Hasta
            <input
              type="date"
              value={hasta}
              onChange={(e) => { setHasta(e.target.value); setPagina(1); }}
              className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm font-normal"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              setBusqueda("");
              setFiltro("");
              setDesde("");
              setHasta("");
              setPagina(1);
            }}
            className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Limpiar filtros
          </button>
        </div>

        <div className="overflow-x-auto rounded-md border border-slate-200">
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
                  <tr key={indice} className="hover:bg-slate-50">
                    {reporte.columnas.map((columna) => (
                      <td
                        key={columna.clave}
                        className={`whitespace-nowrap px-3 py-3 text-slate-700 ${
                          columna.codigo ? "font-mono tabular-nums" : ""
                        } ${columna.derecha ? "text-right tabular-nums" : ""}`}
                      >
                        {fila[columna.clave] ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span>
            {datosFiltrados.length} resultados · Página {pagina} de {totalPaginas}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagina <= 1}
              onClick={() => setPagina((actual) => actual - 1)}
              className="rounded-md border border-slate-300 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              type="button"
              disabled={pagina >= totalPaginas}
              onClick={() => setPagina((actual) => actual + 1)}
              className="rounded-md border border-slate-300 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Siguiente
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
