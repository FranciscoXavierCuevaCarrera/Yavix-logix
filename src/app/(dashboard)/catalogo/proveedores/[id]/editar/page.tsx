
import Link from "next/link";

import { puedeHacer } from "@/lib/permissions";
import { obtenerRolActual } from "@/lib/session";

import { EditarProveedorClient } from "./editar-proveedor-client";

interface EditarProveedorPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditarProveedorPage({
  params,
}: EditarProveedorPageProps) {
  const rol = await obtenerRolActual();
  const puedeGestionarProveedores =
    rol !== null && puedeHacer(rol, "proveedores_gestionar");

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

  const { id } = await params;

  return <EditarProveedorClient id={id} />;
}
