"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DataTable, type Columna } from "@/components/shared/data_table";
import { EstadoChip, type EstadoRma } from "@/components/shared/estado_chip";
import { EstadoCarga } from "@/components/shared/estado_carga";
import { EstadoError } from "@/components/shared/estado_error";
import { EstadoVacio } from "@/components/shared/estado_vacio";
import { puedeVerModulo } from "@/lib/permissions";
import { useRol } from "@/lib/rol-context";
import { obtenerCasosRMA } from "@/lib/services/rma.service";
import type { CasoRMAListado } from "@/types/rma";

// Acceso solo ADMIN y POSTVENTA (puedeVerModulo). El middleware también redirige.
// BACKEND: al conectar el servicio real, el servidor debe validar el rol.

export default function RmaPage() {
  const rol = useRol();
  const [casos, setCasos] = useState<CasoRMAListado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtroEstado, setFiltroEstado] = useState<EstadoRma | "TODOS">(
    "TODOS"
  );
  const [intento, setIntento] = useState(0);

  const cargarCasos = useCallback(async () => {
    setCargando(true);
    setError(null);

    try {
      const resultado = await obtenerCasosRMA();
      setCasos(resultado);
    } catch {
      setError("No se pudieron cargar los casos RMA.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarCasos();
  }, [cargarCasos, intento]);

  const casosFiltrados = useMemo(
    () =>
      filtroEstado === "TODOS"
        ? casos
        : casos.filter((caso) => caso.estado === filtroEstado),
    [casos, filtroEstado]
  );

  const textoBusqueda = useCallback(
    (caso: CasoRMAListado) =>
      `${caso.codigo} ${caso.serie} ${caso.fallaReportada}`,
    []
  );

  const columnas = useMemo<Columna<CasoRMAListado>[]>(
    () => [
      {
        clave: "codigo",
        titulo: "Código RMA",
        esCodigo: true,
        render: (caso) => caso.codigo,
      },
      {
        clave: "serie",
        titulo: "Serie de unidad",
        esCodigo: true,
        render: (caso) => caso.serie,
      },
      {
        clave: "estado",
        titulo: "Estado",
        render: (caso) => <EstadoChip estado={caso.estado} />,
      },
      {
        clave: "garantia",
        titulo: "Garantía",
        render: (caso) =>
          caso.garantiaClienteVigente ? (
            <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
              Vigente
            </span>
          ) : (
            <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
              No vigente
            </span>
          ),
      },
      {
        clave: "falla",
        titulo: "Falla reportada",
        render: (caso) => caso.fallaReportada,
      },
    ],
    []
  );

  if (!puedeVerModulo(rol, "rma")) {
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-lg font-semibold text-slate-900">
          Acceso restringido
        </h1>
        <p className="text-sm text-slate-600">
          No tienes permisos para ver el módulo de RMA.
        </p>
        <Link
          href="/catalogo"
          className="inline-block min-h-11 py-2.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const totalCasos = casos.length;

  const enProceso = casos.filter(
    (caso) =>
      caso.estado === "RECIBIDO_CLIENTE" ||
      caso.estado === "EN_DIAGNOSTICO" ||
      caso.estado === "ENVIADO_PROVEEDOR"
  ).length;

  const resueltos = casos.filter(
    (caso) =>
      caso.estado === "RESUELTO_REEMPLAZO" ||
      caso.estado === "RESUELTO_NOTA_CREDITO"
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Gestión de RMA
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Administración y seguimiento de casos de devolución, garantía y
          servicio técnico.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total de casos</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">
            {totalCasos}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Casos en proceso</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-amber-600">
            {enProceso}
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Casos resueltos</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-green-600">
            {resueltos}
          </p>
        </div>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Casos registrados
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Consulta el estado y la información de cada caso RMA.
            </p>
          </div>

          <span className="w-fit rounded-md bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
            Datos de demostración
          </span>
        </div>

        <div className="mb-4">
          <label
            htmlFor="filtro-estado-rma"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Filtrar por estado
          </label>
          <select
            id="filtro-estado-rma"
            value={filtroEstado}
            onChange={(e) =>
              setFiltroEstado(e.target.value as EstadoRma | "TODOS")
            }
            className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500 sm:max-w-xs"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="RECIBIDO_CLIENTE">Recibido del cliente</option>
            <option value="EN_DIAGNOSTICO">En diagnóstico</option>
            <option value="ENVIADO_PROVEEDOR">Enviado al proveedor</option>
            <option value="RESUELTO_REEMPLAZO">Resuelto por reemplazo</option>
            <option value="RESUELTO_NOTA_CREDITO">
              Resuelto por nota de crédito
            </option>
            <option value="RECHAZADO">Rechazado</option>
          </select>
        </div>

        {cargando ? (
          <EstadoCarga mensaje="Cargando casos RMA..." />
        ) : error ? (
          <EstadoError
            mensaje={error}
            onReintentar={() => setIntento((actual) => actual + 1)}
          />
        ) : totalCasos === 0 ? (
          <EstadoVacio
            titulo="No hay casos RMA registrados"
            descripcion="Cuando existan casos, aparecerán en este listado."
          />
        ) : (
          <DataTable
            columnas={columnas}
            datos={casosFiltrados}
            textoBusqueda={textoBusqueda}
            placeholderBusqueda="Buscar por código, serie o falla..."
          />
        )}
      </section>
    </div>
  );
}