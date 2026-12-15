
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { puedeHacer } from "@/lib/permissions";
import { useRol } from "@/lib/rol-context";
import {
  actualizarProveedor,
  obtenerProveedorPorId,
} from "@/lib/services/proveedores.service";
import type { Proveedor } from "@/types/proveedor";

import { ProveedorForm } from "../../proveedor-form";

interface EditarProveedorClientProps {
  id: string;
}

export function EditarProveedorClient({ id }: EditarProveedorClientProps) {
  const router = useRouter();
  const rol = useRol();

  const puedeGestionarProveedores = puedeHacer(
    rol,
    "proveedores_gestionar"
  );

  const [proveedor, setProveedor] = useState<Proveedor | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let cancelado = false;

    async function cargarProveedor() {
      try {
        const datos = await obtenerProveedorPorId(id);

        if (!cancelado) {
          if (datos) {
            setProveedor(datos);
          } else {
            setError("No se encontró el proveedor solicitado.");
          }
        }
      } catch {
        if (!cancelado) {
          setError("No se pudo cargar el proveedor.");
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    cargarProveedor();

    return () => {
      cancelado = true;
    };
  }, [id]);

  const handleUpdate = async (
    data: Parameters<typeof actualizarProveedor>[1]
  ) => {
    if (!puedeGestionarProveedores) {
      return;
    }

    setGuardando(true);

    try {
      // BACKEND: el servidor deberá revalidar la sesión y el permiso
      // "proveedores_gestionar" al conectar el servicio real.
      await actualizarProveedor(id, data);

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
            No tienes permisos para editar proveedores.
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

  if (cargando) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <p className="text-sm text-slate-600">
          Cargando proveedor...
        </p>
      </main>
    );
  }

  if (error || !proveedor) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <h1 className="text-lg font-semibold text-slate-900">
            Proveedor no encontrado
          </h1>

          <p className="text-sm text-slate-600">
            {error ?? "No se encontró el proveedor solicitado."}
          </p>

          <Link
            href="/catalogo/proveedores"
            className="text-sm font-medium text-indigo-600 hover:underline"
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
              Editar proveedor
            </h1>

            <p className="text-sm text-slate-500">
              RUC actual:{" "}
              <span className="font-mono font-medium text-slate-700 tabular-nums">
                {proveedor.ruc}
              </span>
            </p>
          </div>

          <Link
            href="/catalogo/proveedores"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            Volver a proveedores
          </Link>
        </div>

        <ProveedorForm
          initialData={proveedor}
          onSubmit={handleUpdate}
          isLoading={guardando}
        />
      </div>
    </main>
  );
}
