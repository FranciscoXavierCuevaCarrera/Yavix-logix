
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { DataTable, type Columna } from "@/components/shared/data_table";
import { puedeHacer, puedeVerCostos } from "@/lib/permissions";
import { useRol } from "@/lib/rol-context";
import {
  obtenerProductos,
  obtenerProductosSinCostos,
} from "@/lib/services/productos.service";
import type { Producto, ProductoSinCostos } from "@/types/producto";

type ProductoCatalogo = Producto | ProductoSinCostos;

const formatoMoneda = (valor: number) =>
  valor.toLocaleString("es-EC", {
    style: "currency",
    currency: "USD",
  });

export default function ProductosPage() {
  const rol = useRol();
  const mostrarCostos = puedeVerCostos(rol);
  const puedeEditarProductos = puedeHacer(rol, "productos_editar");

  const [productos, setProductos] = useState<ProductoCatalogo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let cancelado = false;

    async function cargarProductos() {
      try {
        setCargando(true);
        setError(null);

        const datos = mostrarCostos
          ? await obtenerProductos()
          : await obtenerProductosSinCostos();

        if (!cancelado) {
          setProductos(datos);
        }
      } catch {
        if (!cancelado) {
          setError("No se pudieron cargar los productos.");
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    void cargarProductos();

    return () => {
      cancelado = true;
    };
  }, [mostrarCostos, intento]);

  const columnas: Columna<ProductoCatalogo>[] = [
    {
      clave: "sku",
      titulo: "SKU",
      esCodigo: true,
      render: (producto) => producto.sku,
    },
    {
      clave: "nombre",
      titulo: "Producto",
      render: (producto) => (
        <div className="space-y-1">
          <p className="font-medium text-slate-900">{producto.nombre}</p>
          {puedeEditarProductos ? (
            <Link
              href={`/catalogo/productos/${producto.id}/editar`}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Editar producto
            </Link>
          ) : null}
        </div>
      ),
    },
    {
      clave: "marca",
      titulo: "Marca",
      render: (producto) => producto.marca,
    },
    {
      clave: "categoria",
      titulo: "Categoría",
      render: (producto) => producto.categoria,
    },
    {
      clave: "requiereSerie",
      titulo: "Control",
      render: (producto) =>
        producto.requiereSerie ? "Número de serie" : "Por cantidad",
    },
    {
      clave: "mesesGarantia",
      titulo: "Garantía",
      alinearDerecha: true,
      render: (producto) => `${producto.mesesGarantia} meses`,
    },
    {
      clave: "stockMinimo",
      titulo: "Stock mínimo",
      alinearDerecha: true,
      render: (producto) => producto.stockMinimo,
    },
    {
      clave: "precioVenta",
      titulo: "Precio de venta",
      alinearDerecha: true,
      render: (producto) => formatoMoneda(producto.precioVenta),
    },
    ...(mostrarCostos
      ? [
          {
            clave: "costoPromedio",
            titulo: "Costo promedio",
            alinearDerecha: true,
            render: (producto: ProductoCatalogo) =>
              "costoPromedio" in producto
                ? formatoMoneda(producto.costoPromedio)
                : "—",
          },
        ]
      : []),
    {
      clave: "activo",
      titulo: "Estado",
      render: (producto) => (
        <span
          className={
            producto.activo
              ? "rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700"
              : "rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600"
          }
        >
          {producto.activo ? "Activo" : "Inactivo"}
        </span>
      ),
    },
  ];

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Catálogo / Productos
          </p>

          <h1 className="text-2xl font-semibold text-slate-900">
            Productos
          </h1>

          <p className="mt-1 text-sm text-slate-600">
            Consulta y busca los productos registrados en el sistema.
          </p>
        </div>

        {puedeEditarProductos ? (
          <Link
            href="/catalogo/productos/nuevo"
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Nuevo producto
          </Link>
        ) : null}
      </div>

      {cargando ? (
        <div className="rounded-lg border bg-white p-8 text-center text-slate-600">
          Cargando productos...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-6 text-center"
        >
          <p className="font-medium text-red-700">{error}</p>

          <button
            onClick={() => setIntento((actual) => actual + 1)}
            className="mt-3 rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
          >
            Intentar nuevamente
          </button>
        </div>
      ) : productos.length === 0 ? (
        <div className="rounded-lg border bg-white p-8 text-center">
          <p className="font-medium text-slate-700">
            No hay productos registrados.
          </p>

          <p className="mt-1 text-sm text-slate-500">
            {puedeEditarProductos
              ? "Puedes comenzar registrando un nuevo producto."
              : "No hay información disponible para mostrar."}
          </p>
        </div>
      ) : (
        <DataTable
          columnas={columnas}
          datos={productos}
          textoBusqueda={(producto) =>
            [
              producto.sku,
              producto.nombre,
              producto.marca,
              producto.categoria,
            ]
              .filter(Boolean)
              .join(" ")
          }
          placeholderBusqueda="Buscar por SKU, nombre, marca o categoría..."
        />
      )}
    </main>
  );
}
