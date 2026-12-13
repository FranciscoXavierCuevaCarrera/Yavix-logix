"use client";

import { useMemo, useState } from "react";
import { useRol } from "@/lib/rol-context";
import { puedeVerModulo } from "@/lib/permissions";
import {
  EstadoChip,
  type EstadoChipValor,
} from "@/components/shared/estado_chip";

type ReporteId = "R1" | "R2" | "R3" | "R4" | "R5";
type Valor = string | number | boolean;

type Fila = Record<string, Valor> & {
  _fecha: string;
};

type Columna = {
  clave: string;
  titulo: string;
  codigo?: boolean;
  derecha?: boolean;
};

type Filtro = {
  clave: string;
  etiqueta: string;
  opciones: { valor: string; etiqueta: string }[];
};

type Reporte = {
  id: ReporteId;
  titulo: string;
  descripcion: string;
  columnas: Columna[];
  filtros: Filtro[];
  mostrarFechas?: boolean;
  datos: Fila[];
};

// MOCK: datos de demostración para los cinco reportes.
// Los SKU y números de serie se alinean con los servicios de productos e inventario.
// Estos datos no sustituyen la conexión con la base de datos.
const reportes: Reporte[] = [
  {
    id: "R1",
    titulo: "Inventario Valorizado y Stock por Bodega",
    descripcion: "Existencias, disponibilidad y valoración del inventario.",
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
    filtros: [
      {
        clave: "bodegaId",
        etiqueta: "Bodega",
        opciones: [
          { valor: "bod-001", etiqueta: "BOD-UIO-01" },
          { valor: "bod-002", etiqueta: "BOD-GYE-01" },
        ],
      },
      {
        clave: "categoria",
        etiqueta: "Categoría",
        opciones: [
          { valor: "Celulares", etiqueta: "Celulares" },
          { valor: "Accesorios", etiqueta: "Accesorios" },
        ],
      },
      {
        clave: "soloBajoMinimo",
        etiqueta: "Solo bajo mínimo",
        opciones: [
          { valor: "true", etiqueta: "Sí" },
          { valor: "false", etiqueta: "No" },
        ],
      },
    ],
    datos: [
      {
        sku: "CEL-SAM-S24-256",
        nombre: "Samsung Galaxy S24 256GB Negro",
        marca: "Samsung",
        tipo: "Serializado",
        categoria: "Celulares",
        bodega: "BOD-UIO-01",
        bodegaId: "bod-001",
        stockDisponible: 12,
        stockReservado: 2,
        stockEnTransito: 1,
        stockMinimo: 5,
        estadoAlerta: "Normal",
        costoUnitarioRef: "$680.00",
        valorTotal: "$10,200.00",
        soloBajoMinimo: false,
        _fecha: "2026-12-10",
      },
      {
        sku: "ACC-ANK-CHG-65W",
        nombre: "Cargador Anker USB-C GaN 65W",
        marca: "Anker",
        tipo: "Accesorio",
        categoria: "Accesorios",
        bodega: "BOD-GYE-01",
        bodegaId: "bod-002",
        stockDisponible: 3,
        stockReservado: 1,
        stockEnTransito: 0,
        stockMinimo: 10,
        estadoAlerta: "Stock bajo",
        costoUnitarioRef: "$18.50",
        valorTotal: "$55.50",
        soloBajoMinimo: true,
        _fecha: "2026-12-09",
      },
    ],
  },
  {
    id: "R2",
    titulo: "Compras, Recepciones y Cumplimiento de Proveedores",
    descripcion: "Seguimiento de órdenes de compra y recepciones.",
    mostrarFechas: true,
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
    filtros: [
      {
        clave: "proveedorId",
        etiqueta: "Proveedor",
        opciones: [
          { valor: "prov-004", etiqueta: "TecnoGuayas Mayorista S.A." },
          { valor: "prov-001", etiqueta: "Importadora Andina Tech S.A." },
        ],
      },
      {
        clave: "bodegaDestinoId",
        etiqueta: "Bodega destino",
        opciones: [
          { valor: "bod-001", etiqueta: "BOD-UIO-01" },
          { valor: "bod-002", etiqueta: "BOD-GYE-01" },
        ],
      },
      {
        clave: "estado",
        etiqueta: "Estado",
        opciones: [
          { valor: "APROBADA", etiqueta: "APROBADA" },
          { valor: "CERRADA_PARCIAL", etiqueta: "CERRADA_PARCIAL" },
        ],
      },
    ],
    datos: [
      {
        codigoOC: "OC-2026-0001",
        fechaCreacion: "2026-12-08",
        proveedor: "TecnoGuayas Mayorista S.A.",
        proveedorId: "prov-004",
        bodegaDestino: "BOD-UIO-01",
        bodegaDestinoId: "bod-001",
        estado: "APROBADA",
        unidadesOrdenadas: 20,
        unidadesRecibidas: 20,
        porcentajeCumplimiento: "100%",
        montoTotalOrdenado: "$8,500.00",
        montoRecibido: "$8,500.00",
        _fecha: "2026-12-08",
      },
      {
        codigoOC: "OC-2026-0002",
        fechaCreacion: "2026-12-10",
        proveedor: "Importadora Andina Tech S.A.",
        proveedorId: "prov-001",
        bodegaDestino: "BOD-GYE-01",
        bodegaDestinoId: "bod-002",
        estado: "CERRADA_PARCIAL",
        unidadesOrdenadas: 15,
        unidadesRecibidas: 8,
        porcentajeCumplimiento: "53%",
        montoTotalOrdenado: "$4,200.00",
        montoRecibido: "$2,240.00",
        _fecha: "2026-12-10",
      },
    ],
  },
  {
    id: "R3",
    titulo: "Despachos, Ventas y SLA de Preparación",
    descripcion: "Tiempos de preparación, despachos y márgenes de venta.",
    mostrarFechas: true,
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
    filtros: [
      {
        clave: "bodegaId",
        etiqueta: "Bodega",
        opciones: [
          { valor: "bod-001", etiqueta: "BOD-UIO-01" },
          { valor: "bod-002", etiqueta: "BOD-GYE-01" },
        ],
      },
      {
        clave: "despachadoPorId",
        etiqueta: "Responsable",
        opciones: [
          { valor: "OPERADOR-01", etiqueta: "Operador 01" },
          { valor: "OPERADOR-02", etiqueta: "Operador 02" },
        ],
      },
      {
        clave: "transportista",
        etiqueta: "Transportista",
        opciones: [
          { valor: "Servientrega", etiqueta: "Servientrega" },
          { valor: "Tramaco", etiqueta: "Tramaco" },
        ],
      },
    ],
    datos: [
      {
        codigoPedido: "PED-2026-0001",
        fechaCreacion: "2026-12-09",
        fechaInicioPreparacion: "2026-12-09",
        fechaDespacho: "2026-12-09",
        tiempoPreparacionMinutos: 35,
        tiempoTotalHoras: 2,
        bodega: "BOD-UIO-01",
        bodegaId: "bod-001",
        operadorResponsable: "Operador 01",
        despachadoPorId: "OPERADOR-01",
        transportista: "Servientrega",
        guiaEnvio: "GUIA-001",
        totalUnidades: 3,
        montoVenta: "$2,100.00",
        costoMercaderia: "$1,500.00",
        margenBruto: "$600.00",
        _fecha: "2026-12-09",
      },
      {
        codigoPedido: "PED-2026-0002",
        fechaCreacion: "2026-12-10",
        fechaInicioPreparacion: "2026-12-10",
        fechaDespacho: "2026-12-10",
        tiempoPreparacionMinutos: 50,
        tiempoTotalHoras: 3,
        bodega: "BOD-GYE-01",
        bodegaId: "bod-002",
        operadorResponsable: "Operador 02",
        despachadoPorId: "OPERADOR-02",
        transportista: "Tramaco",
        guiaEnvio: "GUIA-002",
        totalUnidades: 2,
        montoVenta: "$950.00",
        costoMercaderia: "$700.00",
        margenBruto: "$250.00",
        _fecha: "2026-12-10",
      },
    ],
  },
  {
    id: "R4",
    titulo: "Garantías, Tasas de Falla y RMA a Proveedor",
    descripcion: "Casos RMA, vigencia de garantías y tiempos de resolución.",
    mostrarFechas: true,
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
    filtros: [
      {
        clave: "proveedorId",
        etiqueta: "Proveedor",
        opciones: [
          { valor: "prov-004", etiqueta: "TecnoGuayas Mayorista S.A." },
          { valor: "prov-001", etiqueta: "Importadora Andina Tech S.A." },
        ],
      },
      {
        clave: "marca",
        etiqueta: "Marca",
        opciones: [
          { valor: "Samsung", etiqueta: "Samsung" },
          { valor: "Lenovo", etiqueta: "Lenovo" },
        ],
      },
      {
        clave: "estado",
        etiqueta: "Estado RMA",
        opciones: [
          { valor: "RECIBIDO_CLIENTE", etiqueta: "RECIBIDO_CLIENTE" },
          { valor: "EN_DIAGNOSTICO", etiqueta: "EN_DIAGNOSTICO" },
          { valor: "ENVIADO_PROVEEDOR", etiqueta: "ENVIADO_PROVEEDOR" },
          { valor: "RESUELTO_REEMPLAZO", etiqueta: "RESUELTO_REEMPLAZO" },
          { valor: "RESUELTO_NOTA_CREDITO", etiqueta: "RESUELTO_NOTA_CREDITO" },
          { valor: "RECHAZADO", etiqueta: "RECHAZADO" },
        ],
      },
    ],
    datos: [
      {
        codigoRMA: "RMA-2026-0001",
        numeroSerie: "SN-E1F2G3H4I5",
        sku: "CEL-SAM-S24-256",
        marca: "Samsung",
        proveedor: "TecnoGuayas Mayorista S.A.",
        proveedorId: "prov-004",
        estado: "ENVIADO_PROVEEDOR",
        garantiaClienteVigente: "Sí",
        garantiaProveedorVigente: "Sí",
        fechaIngreso: "2026-12-05",
        fechaEnvioProveedor: "2026-12-07",
        fechaCierre: "—",
        fechaEntregaCliente: "—",
        diasEnProceso: 6,
        _fecha: "2026-12-05",
      },
      {
        codigoRMA: "RMA-2026-0002",
        numeroSerie: "SN-J6K7L8M9N0",
        sku: "LAP-LEN-TP14-G4",
        marca: "Lenovo",
        proveedor: "Importadora Andina Tech S.A.",
        proveedorId: "prov-001",
        estado: "RESUELTO_NOTA_CREDITO",
        garantiaClienteVigente: "Sí",
        garantiaProveedorVigente: "Sí",
        fechaIngreso: "2026-12-01",
        fechaEnvioProveedor: "2026-12-03",
        fechaCierre: "2026-12-08",
        fechaEntregaCliente: "—",
        diasEnProceso: 7,
        _fecha: "2026-12-01",
      },
    ],
  },
  {
    id: "R5",
    titulo: "Auditoría de Movimientos y Trazabilidad Completa",
    descripcion: "Historial de movimientos y eventos registrados en el sistema.",
    mostrarFechas: true,
    columnas: [
      { clave: "fecha", titulo: "Fecha" },
      { clave: "numeroSerie", titulo: "Número de serie", codigo: true },
      { clave: "sku", titulo: "SKU", codigo: true },
      { clave: "usuario", titulo: "Usuario" },
      { clave: "accion", titulo: "Acción" },
      { clave: "tipoLog", titulo: "Tipo de registro" },
      { clave: "detalle", titulo: "Detalle" },
    ],
    filtros: [
      {
        clave: "usuarioId",
        etiqueta: "Usuario",
        opciones: [
          { valor: "ADMIN", etiqueta: "ADMIN" },
          { valor: "GERENTE", etiqueta: "GERENTE" },
        ],
      },
      {
        clave: "accion",
        etiqueta: "Acción",
        opciones: [
          { valor: "CAMBIO_ESTADO", etiqueta: "CAMBIO_ESTADO" },
          { valor: "EXPORTAR_REPORTE", etiqueta: "EXPORTAR_REPORTE" },
        ],
      },
      {
        clave: "tipoLog",
        etiqueta: "Tipo de registro",
        opciones: [
          { valor: "Seriales", etiqueta: "Seriales" },
          { valor: "Accesorios", etiqueta: "Accesorios" },
          { valor: "Sistema", etiqueta: "Sistema" },
        ],
      },
    ],
    datos: [
      {
        fecha: "2026-12-10",
        numeroSerie: "SN-A1B2C3D4E5",
        sku: "CEL-SAM-S24-256",
        usuario: "ADMIN",
        usuarioId: "ADMIN",
        accion: "CAMBIO_ESTADO",
        tipoLog: "Seriales",
        detalle: "Cambio de estado de unidad",
        _fecha: "2026-12-10",
      },
      {
        fecha: "2026-12-11",
        numeroSerie: "—",
        sku: "ACC-ANK-CHG-65W",
        usuario: "GERENTE",
        usuarioId: "GERENTE",
        accion: "EXPORTAR_REPORTE",
        tipoLog: "Sistema",
        detalle: "Exportación de reporte registrada (demo)",
        _fecha: "2026-12-11",
      },
    ],
  },
];

export default function ReportesPage() {
  const rol = useRol();

  const [seleccionado, setSeleccionado] = useState<ReporteId>("R1");
  const [busqueda, setBusqueda] = useState("");
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [pagina, setPagina] = useState(1);

  const reporte = reportes.find((item) => item.id === seleccionado)!;

  const datosFiltrados = useMemo(() => {
    return reporte.datos.filter((fila) => {
      const textoFila = Object.entries(fila)
        .filter(([clave]) => !clave.startsWith("_"))
        .map(([, valor]) => String(valor))
        .join(" ")
        .toLowerCase();

      const coincideBusqueda = textoFila.includes(busqueda.toLowerCase());

      const coincideFiltros = reporte.filtros.every((filtro) => {
        const valorSeleccionado = filtros[filtro.clave];
        return (
          !valorSeleccionado ||
          String(fila[filtro.clave] ?? "") === valorSeleccionado
        );
      });

      const coincideDesde = !reporte.mostrarFechas || !desde || fila._fecha >= desde;
      const coincideHasta = !reporte.mostrarFechas || !hasta || fila._fecha <= hasta;

      return (
        coincideBusqueda &&
        coincideFiltros &&
        coincideDesde &&
        coincideHasta
      );
    });
  }, [reporte, busqueda, filtros, desde, hasta]);

  const filasPorPagina = 8;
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
  }

  function limpiarFiltros() {
    setBusqueda("");
    setFiltros({});
    setDesde("");
    setHasta("");
    setPagina(1);
  }

  // Acceso solo GERENTE (puedeVerModulo). El middleware también redirige a /catalogo.
  // BACKEND: al conectar el servicio real, el servidor debe validar el rol.
  if (!puedeVerModulo(rol, "reportes")) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-6">
        <h1 className="text-lg font-semibold text-rose-800">
          Acceso restringido
        </h1>
        <p className="mt-1 text-sm text-rose-700">
          El módulo de reportes está disponible únicamente para el rol GERENTE.
        </p>
      </div>
    );
  }

  const indicadoresCompras = seleccionado === "R2"
    ? {
        monto: "$12,700.00",
        cumplimiento: "80%",
        parciales: reporte.datos
          .filter((fila) => fila.estado === "CERRADA_PARCIAL")
          .map((fila) => String(fila.codigoOC))
          .join(", ") || "Ninguna",
      }
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Reportes gerenciales
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Consulta y previsualiza la información de gestión del sistema.
        </p>
      </div>

      <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Datos de demostración (MOCK). La conexión con el backend y las
        exportaciones estarán disponibles posteriormente.
      </div>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {reportes.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => cambiarReporte(item.id)}
            className={`min-h-11 rounded-lg border p-4 text-left transition-colors ${
              seleccionado === item.id
                ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500"
                : "border-slate-200 bg-white hover:border-indigo-300"
            }`}
          >
            <span className="text-xs font-semibold text-indigo-600">
              {item.id}
            </span>
            <h2 className="mt-2 text-sm font-semibold text-slate-900">
              {item.titulo}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {item.descripcion}
            </p>
          </button>
        ))}
      </section>

      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {reporte.titulo}
            </h2>
            <p className="text-xs text-slate-500">
              Vista previa · Información MOCK
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled
              title="Exportación pendiente de conexión con el backend"
              className="min-h-11 cursor-not-allowed rounded-md border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-400"
            >
              Exportar Excel (Pendiente)
            </button>
            <button
              type="button"
              disabled
              title="Exportación pendiente de conexión con el backend"
              className="min-h-11 cursor-not-allowed rounded-md border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-400"
            >
              Exportar PDF (Pendiente)
            </button>
          </div>
        </div>

        {indicadoresCompras && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Total invertido</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {indicadoresCompras.monto}
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">
                Cumplimiento de recepción
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {indicadoresCompras.cumplimiento}
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs text-slate-500">
                Órdenes con cierre parcial
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {indicadoresCompras.parciales}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 rounded-md bg-slate-50 p-3 lg:flex-row lg:flex-wrap lg:items-end">
          <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs font-medium text-slate-700">
            Buscar
            <input
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPagina(1);
              }}
              placeholder="Buscar por serie, SKU u otro dato..."
              className="min-h-11 rounded-md border border-slate-300 bg-white px-3 text-sm font-normal outline-none focus:border-indigo-500"
            />
          </label>

          {reporte.filtros.map((filtro) => (
            <label
              key={filtro.clave}
              className="flex min-w-40 flex-col gap-1 text-xs font-medium text-slate-700"
            >
              {filtro.etiqueta}
              <select
                value={filtros[filtro.clave] ?? ""}
                onChange={(e) => {
                  setFiltros((actuales) => ({
                    ...actuales,
                    [filtro.clave]: e.target.value,
                  }));
                  setPagina(1);
                }}
                className="min-h-11 rounded-md border border-slate-300 bg-white px-3 text-sm font-normal outline-none focus:border-indigo-500"
              >
                <option value="">Todos</option>
                {filtro.opciones.map((opcion) => (
                  <option key={opcion.valor} value={opcion.valor}>
                    {opcion.etiqueta}
                  </option>
                ))}
              </select>
            </label>
          ))}

          {reporte.mostrarFechas && (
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
          )}

          <button
            type="button"
            onClick={limpiarFiltros}
            className="min-h-11 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-100"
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
                            columna.derecha
                              ? "text-right tabular-nums"
                              : ""
                          }`}
                        >
                          {columna.clave === "estado" &&
                          typeof valor === "string" ? (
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
            {datosFiltrados.length} resultados · Página {pagina} de {totalPaginas}
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagina <= 1}
              onClick={() => setPagina((actual) => actual - 1)}
              className="min-h-11 rounded-md border border-slate-300 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Anterior
            </button>
            <button
              type="button"
              disabled={pagina >= totalPaginas}
              onClick={() => setPagina((actual) => actual + 1)}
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