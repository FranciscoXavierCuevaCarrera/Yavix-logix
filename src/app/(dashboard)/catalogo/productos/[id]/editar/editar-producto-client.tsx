
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  obtenerProductoPorId,
  actualizarProducto,
} from "@/lib/services/productos.service";
import type { ProductoSinCostos } from "@/types/producto";

import { ProductoForm } from "../../producto-form";
import type { ProductoInput } from "../../producto-schema";

interface EditarProductoClientProps {
  id: string;
}

export function EditarProductoClient({ id }: EditarProductoClientProps) {
  const [producto, setProducto] = useState<ProductoSinCostos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState("");

  useEffect(() => {
    let cancelado = false;

    async function cargarProducto() {
      try {
        const datos = await obtenerProductoPorId(id);

        if (!cancelado) {
          if (datos) {
            const { costoPromedio, ...productoSinCostos } = datos;
            void costoPromedio;
            setProducto(productoSinCostos);
          } else {
            setErrorCarga("No se encontró el producto solicitado.");
          }
        }
      } catch {
        if (!cancelado) {
          setErrorCarga("No se pudo cargar el producto.");
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    cargarProducto();

    return () => {
      cancelado = true;
    };
  }, [id]);

  const handleUpdate = async (data: ProductoInput) => {
    setGuardando(true);
    setMensajeExito("");
    setErrorGuardado(null);

    try {
      const actualizado = await actualizarProducto(id, data);
      const { costoPromedio, ...productoSinCostos } = actualizado;
      void costoPromedio;

      setProducto(productoSinCostos);
      setMensajeExito("Producto actualizado correctamente.");
    } catch (error) {
      setErrorGuardado(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el producto."
      );
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <p className="text-sm text-slate-600">Cargando producto...</p>
      </main>
    );
  }

  if (errorCarga || !producto) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <h1 className="text-lg font-semibold text-slate-900">
            Producto no encontrado
          </h1>
          <p className="text-sm text-slate-600">
            {errorCarga ?? "No se encontró el producto solicitado."}
          </p>
          <Link
            href="/catalogo/productos"
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            Volver a productos
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Catálogo / Productos
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Editar producto
            </h1>
            <p className="text-sm text-slate-500">
              SKU actual:{" "}
              <span className="font-mono font-medium text-slate-700 tabular-nums">
                {producto.sku}
              </span>
            </p>
          </div>

          <Link
            href="/catalogo/productos"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            Volver a productos
          </Link>
        </div>

        {mensajeExito ? (
          <div
            role="status"
            className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700"
          >
            {mensajeExito}
          </div>
        ) : null}

        {errorGuardado ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {errorGuardado}
          </div>
        ) : null}

        <ProductoForm
          initialData={producto}
          onSubmit={handleUpdate}
          isLoading={guardando}
        />
      </div>
    </main>
  );
}
