
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { crearProveedor } from "@/lib/services/proveedores.service";
import { puedeHacer, type Rol } from "@/lib/permissions";

import { ProveedorForm } from "../proveedor-form";
import type { ProveedorInput } from "../proveedor-schema";

export default function NuevoProveedorPage() {
  const router = useRouter();
  const [guardando, setGuardando] = useState(false);

  // TODO: Reemplazar el rol mock por el rol de la sesión real y validar permiso en el servidor (Tarea 3, login).
  const rol: Rol = "COMPRAS";
  const puedeGestionarProveedores = puedeHacer(rol, "proveedores_gestionar");

  const handleCreate = async (data: ProveedorInput) => {
    if (!puedeGestionarProveedores) {
      return;
    }

    setGuardando(true);

    try {
      // TODO: Revalidar sesión y permiso "proveedores_gestionar" en el servidor al conectar el servicio real.
      await crearProveedor(data);
      router.push("/catalogo/proveedores");
      router.refresh();
    } finally {
      setGuardando(false);
    }
  };

  if (!puedeGestionarProveedores) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <h1 className="text-lg font-semibold text-slate-900">
            Acceso restringido
          </h1>
          <p className="text-sm text-slate-600">
            No tienes permisos para registrar nuevos proveedores.
          </p>
          <Link
            href="/catalogo/proveedores"
            className="inline-block text-sm font-medium text-indigo-600 hover:underline"
          >
            Volver a proveedores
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
