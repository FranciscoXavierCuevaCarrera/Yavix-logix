"use client";

import { useState } from "react";
import Link from "next/link";

import { puedeHacer } from "@/lib/permissions";
import { useRol } from "@/lib/rol-context";
import { crearProducto } from "@/lib/services/productos.service";

import { ProductoForm } from "../producto-form";
import type { ProductoInput } from "../producto-schema";

export default function NuevoProductoPage() {
  const rol = useRol();
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState("");
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);

  const puedeEditarProductos = puedeHacer(rol, "productos_editar");

  const handleCreate = async (data: ProductoInput) => {
    if (!puedeEditarProductos) {
      return;
    }

    setGuardando(true);
    setMensajeExito("");
    setErrorGuardado(null);

    try {
      await crearProducto(data);
      setMensajeExito("Producto registrado correctamente.");
    } catch (error) {
      setErrorGuardado(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el producto."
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
            href="/catalogo"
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
            href="/catalogo"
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

        <ProductoForm onSubmit={handleCreate} isLoading={guardando} />
      </div>
    </main>
  );
}