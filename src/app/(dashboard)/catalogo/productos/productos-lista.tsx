
"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ProductoListado } from "./page";

interface ProductosListaProps {
  productos: ProductoListado[];
  error?: string | null;
}

export default function ProductosLista({
  productos,
  error = null,
}: ProductosListaProps) {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [isPending, startTransition] = useTransition();

  const productosFiltrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase();

    if (!termino) return productos;

    return productos.filter(
      (producto) =>
        producto.sku.toLowerCase().includes(termino) ||
        producto.nombre.toLowerCase().includes(termino)
    );
  }, [productos, busqueda]);

  const reintentar = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  if (error) {
    return (
      <section
        className="rounded-lg border border-red-200 bg-red-50 p-6"
        role="alert"
      >
        <p className="font-medium text-red-800">
          No se pudieron cargar los productos.
        </p>
        <p className="mt-2 text-sm text-red-700">{error}</p>

        <button
          type="button"
          onClick={reintentar}
          disabled={isPending}
          className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {isPending ? "Reintentando..." : "Reintentar"}
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Buscar por SKU o nombre..."
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 sm:max-w-md"
        />
      </div>

      {isPending && (
        <p className="text-sm text-slate-500" role="status">
          Actualizando listado...
        </p>
      )}

      {productosFiltrados.length === 0 ? (
        <div className="rounded-lg border p-8 text-center text-slate-500">
          {productos.length === 0
            ? "Todavía no hay productos registrados."
            : "No se encontraron productos con esa búsqueda."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-left">
              <tr>
                <th className="p-3">SKU</th>
                <th className="p-3">Nombre</th>
                <th className="p-3">Marca</th>
                <th className="p-3">Tipo</th>
                <th className="p-3 text-right">Precio venta</th>
                <th className="p-3">Estado</th>
              </tr>
            </thead>

            <tbody>
              {productosFiltrados.map((producto) => (
                <tr key={producto.id} className="border-t">
                  <td className="p-3 font-mono">
                    {producto.sku}
                  </td>

                  <td className="p-3">{producto.nombre}</td>

                  <td className="p-3">{producto.marca}</td>

                  <td className="p-3">
                    {producto.requiereSerie
                      ? "Serializado"
                      : "Accesorio"}
                  </td>

                  <td className="p-3 text-right font-mono tabular-nums">
                    {Number(producto.precioVenta).toFixed(2)}
                  </td>

                  <td className="p-3">
                    <span
                      className={
                        producto.activo
                          ? "rounded-full bg-green-100 px-2 py-1 text-green-700"
                          : "rounded-full bg-red-100 px-2 py-1 text-red-700"
                      }
                    >
                      {producto.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
