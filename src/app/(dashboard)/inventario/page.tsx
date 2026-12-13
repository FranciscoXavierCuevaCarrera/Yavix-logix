
"use client";

import { useEffect, useState } from "react";
import { DataTable, type Columna } from "@/components/shared/data_table";
import {
  obtenerUnidades,
} from "@/lib/services/inventario.service";
import { obtenerProductos } from "@/lib/services/productos.service";
import { bodegasMock } from "@/types/bodega";
import type { UnidadFisica } from "@/types/unidad-fisica";
import type { Producto } from "@/types/producto";
import { useRol } from "@/lib/rol-context";
import { puedeVerCostos } from "@/lib/permissions";

const etiquetasEstado: Record<string, string> = {
  EN_TRANSITO: "En tránsito",
  DISPONIBLE: "Disponible",
  RESERVADO: "Reservado",
  DESPACHADO: "Despachado",
  EN_RMA_CLIENTE: "RMA cliente",
  EN_RMA_PROVEEDOR: "RMA proveedor",
  BAJA: "Baja",
};

export default function InventarioPage() {
  const rol = useRol();
  const mostrarCostos = puedeVerCostos(rol);

  const [unidades, setUnidades] = useState<UnidadFisica[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;

    async function cargarDatos() {
      try {
        setCargando(true);
        setError("");

        const [unidadesObtenidas, productosObtenidos] =
          await Promise.all([
            obtenerUnidades(),
            obtenerProductos(),
          ]);

        if (activo) {
          setUnidades(unidadesObtenidas);
          setProductos(productosObtenidos);
        }
      } catch {
        if (activo) {
          setError("No se pudo cargar el inventario.");
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarDatos();

    return () => {
      activo = false;
    };
  }, []);

  const columnas: Columna<UnidadFisica>[] = [
    {
      clave: "serie",
      titulo: "Número de serie",
      esCodigo: true,
      render: (unidad) => unidad.numeroSerie,
    },
    {
      clave: "producto",
      titulo: "Producto",
      render: (unidad) =>
        productos.find((p) => p.id === unidad.productoId)?.nombre ??
        unidad.productoId,
    },
    {
      clave: "imei",
      titulo: "IMEI",
      esCodigo: true,
      render: (unidad) => unidad.imei ?? "—",
    },
    {
      clave: "bodega",
      titulo: "Bodega",
      render: (unidad) =>
        bodegasMock.find((b) => b.id === unidad.bodegaId)?.nombre ??
        unidad.bodegaId,
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (unidad) => (
        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
          {etiquetasEstado[unidad.estado] ?? unidad.estado}
        </span>
      ),
    },
    ...(mostrarCostos
      ? [
          {
            clave: "costo",
            titulo: "Costo",
            alinearDerecha: true,
            render: (unidad: UnidadFisica) =>
              unidad.costoAdquisicion !== undefined
                ? unidad.costoAdquisicion.toLocaleString("es-EC", {
                    style: "currency",
                    currency: "USD",
                  })
                : "—",
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Inventario
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Consulta las unidades físicas registradas y su estado actual.
        </p>
      </div>

      {cargando ? (
        <p className="text-sm text-slate-500">
          Cargando inventario...
        </p>
      ) : error ? (
        <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border bg-white p-4">
              <p className="text-sm text-slate-500">Total de unidades</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {unidades.length}
              </p>
            </div>

            <div className="rounded-lg border bg-white p-4">
              <p className="text-sm text-slate-500">Disponibles</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {unidades.filter((u) => u.estado === "DISPONIBLE").length}
              </p>
            </div>

            <div className="rounded-lg border bg-white p-4">
              <p className="text-sm text-slate-500">En tránsito</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {unidades.filter((u) => u.estado === "EN_TRANSITO").length}
              </p>
            </div>
          </div>

          <DataTable
            columnas={columnas}
            datos={unidades}
            textoBusqueda={(unidad) => {
              const producto = productos.find(
                (p) => p.id === unidad.productoId
              );

              return [
                unidad.numeroSerie,
                unidad.imei ?? "",
                producto?.nombre ?? "",
                producto?.sku ?? "",
                unidad.bodegaId,
                unidad.estado,
              ].join(" ");
            }}
            placeholderBusqueda="Buscar por serie, IMEI o producto..."
          />
        </>
      )}
    </div>
  );
}
