import Link from "next/link";

import { puedeHacer, type Rol } from "@/lib/permissions";

import { EditarProductoClient } from "./editar-producto-client";

interface EditarProductoPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditarProductoPage({
  params,
}: EditarProductoPageProps) {
  // TODO: Obtener el rol real desde la sesión validada en BD y verificar permiso en el servidor (Tarea 3, login / SECURITY_AND_PRIVACY.md).
  const rol: Rol = "COMPRAS";
  const puedeEditarProductos = puedeHacer(rol, "productos_editar");

  if (!puedeEditarProductos) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-6">
          <h1 className="text-lg font-semibold text-slate-900">
            Acceso restringido
          </h1>
          <p className="text-sm text-slate-600">
            No tienes permisos para editar productos.
          </p>
          <Link
            href="/catalogo/productos"
            className="inline-block text-sm font-medium text-indigo-600 hover:underline"
          >
            Volver a productos
          </Link>
        </div>
      </main>
    );
  }

  const { id } = await params;

  return <EditarProductoClient id={id} />;
}
