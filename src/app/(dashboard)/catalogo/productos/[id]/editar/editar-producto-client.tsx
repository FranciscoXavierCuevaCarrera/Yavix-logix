"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateProductoAction } from "@/actions/compras.actions";
import { ProductoForm } from "../../producto-form";
import type {
  ProductoActionPayload,
  ProductoCatalogoFormData,
} from "../../producto-schema";

interface EditarProductoClientProps {
  id: string;
  initialData: ProductoCatalogoFormData;
}

export function EditarProductoClient({
  id,
  initialData,
}: EditarProductoClientProps) {
  const router = useRouter();
  const [guardando, setGuardando] = useState(false);

  const handleUpdate = async (data: ProductoActionPayload) => {
    setGuardando(true);
    try {
      const result = await updateProductoAction({ id, ...data });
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
            Editar producto
          </h1>
          <p className="text-sm text-slate-500">
            SKU actual:{" "}
            <span className="font-mono font-medium text-slate-700 tabular-nums">
              {initialData.sku}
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
        initialData={initialData}
        onSubmit={handleUpdate}
        onCancel={() => router.push("/catalogo/productos")}
        isLoading={guardando}
      />
    </div>
  );
}
