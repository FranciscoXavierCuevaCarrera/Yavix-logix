"use client";

import { useState } from "react";
import Link from "next/link";

import { ProveedorForm } from "../../proveedor-form";
import { ProveedorResumenDemo } from "../../proveedor-resumen-demo";
import type { Proveedor, ProveedorInput } from "../../proveedor-schema";

interface EditarProveedorClientProps {
  proveedor: Proveedor;
}

export function EditarProveedorClient({
  proveedor,
}: EditarProveedorClientProps) {
  const [proveedorActual, setProveedorActual] = useState<Proveedor>(proveedor);
  const [ultimoEnvio, setUltimoEnvio] = useState<ProveedorInput | null>(null);

  const handleUpdate = (data: ProveedorInput) => {
    setProveedorActual((prev) => ({
      ...prev,
      ruc: data.ruc,
      razonSocial: data.razonSocial,
      contacto: data.contacto ?? null,
      email: data.email ?? null,
      telefono: data.telefono ?? null,
    }));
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
              Editar proveedor
            </h1>
            <p className="text-sm text-slate-500">
              RUC actual:{" "}
              <span className="font-mono font-medium text-slate-700 tabular-nums">
                {proveedorActual.ruc}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-4 text-sm font-medium">
            <Link
              href="/catalogo/proveedores/nuevo"
              className="text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              Probar modo creación
            </Link>
            <Link
              href={
                proveedorActual.id === "prov-1"
                  ? "/catalogo/proveedores/prov-2/editar"
                  : "/catalogo/proveedores/prov-1/editar"
              }
              className="text-slate-600 hover:text-slate-900 hover:underline"
            >
              Cambiar demo
            </Link>
          </div>
        </div>

        <ProveedorForm initialData={proveedorActual} onSubmit={handleUpdate} />

        {ultimoEnvio ? (
          <ProveedorResumenDemo
            titulo="Cambios validados en modo edición (vista de prueba local)."
            datos={ultimoEnvio}
          />
        ) : null}
      </div>
    </main>
  );
}
