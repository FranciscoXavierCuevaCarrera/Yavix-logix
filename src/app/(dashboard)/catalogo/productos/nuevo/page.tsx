"use client";

import { useState } from "react";
import Link from "next/link";

import { puedeHacer, type Rol } from "@/lib/permissions";

import { ProductoForm } from "../producto-form";
import type { ProductoInput } from "../producto-schema";

export default function NuevoProductoPage() {
  const [guardando, setGuardando] = useState(false);

  // TODO: Reemplazar el rol mock por el rol de la sesión real y validar permiso en el servidor (Tarea 3, login).
  const rol: Rol = "COMPRAS";
  const puedeEditarProductos = puedeHacer(rol, "productos_editar");

  const handleCreate = async (data: ProductoInput) => {
    if (!puedeEditarProductos) {
      return;
    }

    setGuardando(true);

    try {
      // TODO: Revalidar sesión y permiso "productos_editar" en el servidor, conectar crearProducto(data) y redirigir a "/catalogo/productos" con router.push + router.refresh().
      void data;
      throw new Error(
        "El servicio para registrar productos (crearProducto) aún no está implementado."
      );
    } finally {
      setGuardando(false);
    }
  };

  if (!puedeEditarProductos) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <h1 className="text-lg font-semibold text-slate-900">
            Acceso restringido
          </h1>
          <p className="text-sm text-slate-600">
            No tienes permisos para registrar nuevos productos.
          </p>
          <Link
            href="/catalogo/productos"
            className="inline-block text-sm font-medium text-indigo-600 hover:underline"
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
              Nuevo producto
            </h1>
          </div>

          <Link
            href="/catalogo/productos"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            Volver a productos
          </Link>
        </div>

        <ProductoForm
          onSubmit={handleCreate}
          isLoading={guardando}
        />
      </div>
    </main>
  );
}
