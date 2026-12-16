"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleProductoActivoAction } from "@/actions/compras.actions";
import { DataTable, type Columna } from "@/components/shared/data_table";
import { Button } from "@/components/ui/button";

export interface CatalogoProductoRow {
  id: string;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  requiereSerie: boolean;
  mesesGarantiaCliente: number;
  mesesGarantiaProveedor: number;
  stockMinimo: number;
  precioVenta: string;
  costoPromedio?: string;
  activo: boolean;
}

interface ProductosClientProps {
  productos: CatalogoProductoRow[];
  canViewCosts: boolean;
  canEdit: boolean;
}

export function ProductosClient({
  productos,
  canViewCosts,
  canEdit,
}: ProductosClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleToggle = (prod: CatalogoProductoRow) => {
    if (!canEdit) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleProductoActivoAction({
        id: prod.id,
        activo: !prod.activo,
      });

      if (!result.ok) {
        setFeedback({ type: "error", text: result.error });
        return;
      }

      setFeedback({
        type: "success",
        text: result.message ?? "Estado actualizado.",
      });
      router.refresh();
    });
  };

  const columnas: Columna<CatalogoProductoRow>[] = [
    {
      clave: "sku",
      titulo: "SKU",
      esCodigo: true,
      render: (producto) => producto.sku,
    },
    {
      clave: "nombre",
      titulo: "Producto",
      render: (producto) => (
        <div className="space-y-1">
          <p className="font-medium text-slate-900">{producto.nombre}</p>
          {canEdit ? (
            <Link
              href={`/catalogo/productos/${producto.id}/editar`}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Editar producto
            </Link>
          ) : null}
        </div>
      ),
    },
    {
      clave: "marca",
      titulo: "Marca",
      render: (producto) => producto.marca,
    },
    {
      clave: "categoria",
      titulo: "Categoría",
      render: (producto) => producto.categoria,
    },
    {
      clave: "requiereSerie",
      titulo: "Control",
      render: (producto) =>
        producto.requiereSerie ? "Serializado" : "Accesorio",
    },
    {
      clave: "garantia",
      titulo: "Garantía (Cli/Prov)",
      esCodigo: true,
      alinearDerecha: true,
      render: (producto) =>
        `${producto.mesesGarantiaCliente}m / ${producto.mesesGarantiaProveedor}m`,
    },
    {
      clave: "stockMinimo",
      titulo: "Stock mín.",
      esCodigo: true,
      alinearDerecha: true,
      render: (producto) => producto.stockMinimo,
    },
    {
      clave: "precioVenta",
      titulo: "Precio venta",
      esCodigo: true,
      alinearDerecha: true,
      render: (producto) => `$${producto.precioVenta}`,
    },
    ...(canViewCosts
      ? [
          {
            clave: "costoPromedio",
            titulo: "Costo prom.",
            esCodigo: true,
            alinearDerecha: true,
            render: (producto: CatalogoProductoRow) =>
              producto.costoPromedio ? `$${producto.costoPromedio}` : "—",
          },
        ]
      : []),
    {
      clave: "activo",
      titulo: "Estado",
      render: (producto) => (
        <span
          className={
            producto.activo
              ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
              : "rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800"
          }
        >
          {producto.activo ? "Activo" : "Inactivo"}
        </span>
      ),
    },
    ...(canEdit
      ? [
          {
            clave: "acciones",
            titulo: "Acciones",
            alinearDerecha: true,
            render: (producto: CatalogoProductoRow) => (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => handleToggle(producto)}
              >
                {producto.activo ? "Desactivar" : "Activar"}
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Catálogo / Productos</p>
          <h1 className="text-2xl font-semibold text-slate-900">Productos</h1>
          <p className="mt-1 text-sm text-slate-600">
            Catálogo maestro sincronizado con PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/catalogo"
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Volver al catálogo
          </Link>
          {canEdit ? (
            <Link
              href="/catalogo/productos/nuevo"
              className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Nuevo producto
            </Link>
          ) : null}
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
              : "rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {productos.length === 0 ? (
        <div className="rounded-lg border bg-white p-8 text-center">
          <p className="font-medium text-slate-700">
            No hay productos registrados.
          </p>
        </div>
      ) : (
        <DataTable
          columnas={columnas}
          datos={productos}
          textoBusqueda={(producto) =>
            [producto.sku, producto.nombre, producto.marca, producto.categoria]
              .filter(Boolean)
              .join(" ")
          }
          placeholderBusqueda="Buscar por SKU, nombre, marca o categoría..."
        />
      )}
    </div>
  );
}
