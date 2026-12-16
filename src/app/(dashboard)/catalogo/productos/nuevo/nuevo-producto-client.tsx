"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createProductoAction } from "@/actions/compras.actions";
import { ProductoForm } from "../producto-form";
import type { ProductoActionPayload } from "../producto-schema";

export function NuevoProductoClient() {
  const router = useRouter();
  const [guardando, setGuardando] = useState(false);

  const handleCreate = async (data: ProductoActionPayload) => {
    setGuardando(true);
    try {
      const result = await createProductoAction(data);
      if (!result.ok) {
        throw new Error(result.error);
      }
      router.push("/catalogo/productos");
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
        onCancel={() => router.push("/catalogo/productos")}
        isLoading={guardando}
      />
    </div>
  );
}
