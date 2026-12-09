"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { obtenerProductosSinCostos } from "@/lib/services/productos.service";
import type { ProductoSinCostos } from "@/types/producto";

import { ProductoForm } from "../../producto-form";
import type { ProductoInput } from "../../producto-schema";

interface EditarProductoClientProps {
  id: string;
}

export function EditarProductoClient({ id }: EditarProductoClientProps) {
  const [producto, setProducto] = useState<ProductoSinCostos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let cancelado = false;

    async function cargarProducto() {
      try {
        // TODO: Reemplazar por obtenerProductoPorId(id) cuando el servicio de productos esté disponible.
        const productos = await obtenerProductosSinCostos();
        const datos = productos.find((item) => item.id === id) ?? null;

        if (!cancelado) {
          if (datos) {
            setProducto(datos);
          } else {
            setError("No se encontró el producto solicitado.");
          }
        }
      } catch {
        if (!cancelado) {
          setError("No se pudo cargar el producto.");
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

    try {
      // TODO: Validar sesión y permiso "productos_editar" en el servidor (SECURITY_AND_PRIVACY.md), conectar actualizarProducto(id, data) de Leandro y redirigir a "/catalogo/productos" con router.push + router.refresh().
      void data;
      throw new Error(
        "El servicio para actualizar productos (actualizarProducto) aún no está implementado."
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

  if (error || !producto) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <h1 className="text-lg font-semibold text-slate-900">
            Producto no encontrado
          </h1>
          <p className="text-sm text-slate-600">
            {error ?? "No se encontró el producto solicitado."}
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

        <ProductoForm
          initialData={producto}
          onSubmit={handleUpdate}
          isLoading={guardando}
        />
      </div>
    </main>
  );
}
