
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { crearProveedor } from "@/lib/services/proveedores.service";

import { ProveedorForm } from "../proveedor-form";
import type { ProveedorInput } from "../proveedor-schema";

export default function NuevoProveedorPage() {
  const router = useRouter();
  const [guardando, setGuardando] = useState(false);

  const handleCreate = async (data: ProveedorInput) => {
    setGuardando(true);

    try {
      await crearProveedor(data);
      router.push("/catalogo/proveedores");
      router.refresh();
    } finally {
      setGuardando(false);
    }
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
            href="/catalogo/proveedores"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            Volver a proveedores
          </Link>
        </div>

        <ProveedorForm
          onSubmit={handleCreate}
          isLoading={guardando}
        />
      </div>
    </main>
  );
}
