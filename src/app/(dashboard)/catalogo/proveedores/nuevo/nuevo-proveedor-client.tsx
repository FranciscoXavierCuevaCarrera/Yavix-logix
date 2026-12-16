"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createProveedorAction } from "@/actions/compras.actions";
import { ProveedorForm } from "../proveedor-form";
import type { ProveedorInput } from "../proveedor-schema";

export function NuevoProveedorClient() {
  const router = useRouter();
  const [guardando, setGuardando] = useState(false);

  const handleCreate = async (data: ProveedorInput) => {
    setGuardando(true);
    try {
      const result = await createProveedorAction({
        ruc: data.ruc,
        razonSocial: data.razonSocial,
        contacto: data.contacto ?? "",
        email: data.email ?? "",
        telefono: data.telefono ?? "",
        activo: true,
      });
      if (!result.ok) {
        throw new Error(result.error);
      }
      router.push("/catalogo/proveedores");
      router.refresh();
    } finally {
      setGuardando(false);
    }
  };

  return (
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
        onCancel={() => router.push("/catalogo/proveedores")}
        isLoading={guardando}
      />
    </div>
  );
}
