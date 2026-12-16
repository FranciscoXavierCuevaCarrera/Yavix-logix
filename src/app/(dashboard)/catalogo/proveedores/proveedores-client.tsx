"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleProveedorActivoAction } from "@/actions/compras.actions";
import { DataTable, type Columna } from "@/components/shared/data_table";
import { Button } from "@/components/ui/button";
import type { Proveedor } from "@/types/proveedor";

interface ProveedoresClientProps {
  proveedores: Proveedor[];
  canEdit: boolean;
}

export function ProveedoresClient({
  proveedores,
  canEdit,
}: ProveedoresClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleToggle = (prov: Proveedor) => {
    if (!canEdit) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleProveedorActivoAction({
        id: prov.id,
        activo: !prov.activo,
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

  const columnas: Columna<Proveedor>[] = [
    {
      clave: "ruc",
      titulo: "RUC",
      esCodigo: true,
      render: (proveedor) => proveedor.ruc,
    },
    {
      clave: "razonSocial",
      titulo: "Razón social",
      render: (proveedor) => (
        <div className="space-y-1">
          <p className="font-medium text-slate-900">{proveedor.razonSocial}</p>
          {canEdit ? (
            <Link
              href={`/catalogo/proveedores/${proveedor.id}/editar`}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Editar proveedor
            </Link>
          ) : null}
        </div>
      ),
    },
    {
      clave: "contacto",
      titulo: "Contacto",
      render: (proveedor) => proveedor.contacto || "No registrado",
    },
    {
      clave: "email",
      titulo: "Correo electrónico",
      render: (proveedor) => proveedor.email || "No registrado",
    },
    {
      clave: "telefono",
      titulo: "Teléfono",
      esCodigo: true,
      render: (proveedor) => proveedor.telefono || "No registrado",
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (proveedor) => (
        <span
          className={
            proveedor.activo
              ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
              : "rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800"
          }
        >
          {proveedor.activo ? "Activo" : "Inactivo"}
        </span>
      ),
    },
    ...(canEdit
      ? [
          {
            clave: "acciones",
            titulo: "Acciones",
            alinearDerecha: true,
            render: (proveedor: Proveedor) => (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => handleToggle(proveedor)}
              >
                {proveedor.activo ? "Desactivar" : "Activar"}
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
          <p className="text-sm text-slate-500">Catálogo / Proveedores</p>
          <h1 className="text-2xl font-semibold text-slate-900">Proveedores</h1>
          <p className="mt-1 text-sm text-slate-600">
            Directorio maestro sincronizado con PostgreSQL.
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
              href="/catalogo/proveedores/nuevo"
              className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Nuevo proveedor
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

      {proveedores.length === 0 ? (
        <div className="rounded-lg border bg-white p-8 text-center">
          <p className="font-medium text-slate-700">
            No hay proveedores registrados.
          </p>
        </div>
      ) : (
        <DataTable
          columnas={columnas}
          datos={proveedores}
          textoBusqueda={(proveedor) =>
            [
              proveedor.ruc,
              proveedor.razonSocial,
              proveedor.contacto,
              proveedor.email,
              proveedor.telefono,
            ]
              .filter(Boolean)
              .join(" ")
          }
          placeholderBusqueda="Buscar por RUC, razón social o contacto..."
        />
      )}
    </div>
  );
}
