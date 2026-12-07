"use client";

import { useState } from "react";
import Link from "next/link";

import { ProveedorForm } from "../proveedor-form";
import { ProveedorResumenDemo } from "../proveedor-resumen-demo";
import type { ProveedorInput } from "../proveedor-schema";

export default function NuevoProveedorPage() {
  const [ultimoEnvio, setUltimoEnvio] = useState<ProveedorInput | null>(null);

  const handleCreate = (data: ProveedorInput) => {
    setUltimoEnvio(data);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Catálogo / Proveedores
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Nuevo proveedor
            </h1>
          </div>

          <Link
            href="/catalogo/proveedores/prov-1/editar"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            Probar modo edición
          </Link>
        </div>

        <ProveedorForm onSubmit={handleCreate} />

        {ultimoEnvio ? (
          <ProveedorResumenDemo
            titulo="Formulario validado en modo creación (vista de prueba local)."
            datos={ultimoEnvio}
          />
        ) : null}
      </div>
    </main>
  );
}
