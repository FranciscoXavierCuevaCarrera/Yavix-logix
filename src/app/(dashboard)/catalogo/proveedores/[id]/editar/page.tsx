import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { obtenerProveedorDemoPorId } from "../../mock-proveedores";
import { EditarProveedorClient } from "./editar-proveedor-client";

interface EditarProveedorPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditarProveedorPage({
  params,
}: EditarProveedorPageProps) {
  const { id } = await params;
  const proveedor = obtenerProveedorDemoPorId(id);

  if (!proveedor) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl">
          <Card className="border-slate-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-slate-900">
                Proveedor no encontrado
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-600">
              <p>
                No existe un proveedor de prueba con el identificador{" "}
                <span className="font-mono font-medium text-slate-900">
                  {id}
                </span>
                .
              </p>
              <div className="flex flex-wrap gap-4 font-medium">
                <Link
                  href="/catalogo/proveedores/prov-1/editar"
                  className="text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  Cargar proveedor demo 1
                </Link>
                <Link
                  href="/catalogo/proveedores/prov-2/editar"
                  className="text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                  Cargar proveedor demo 2
                </Link>
                <Link
                  href="/catalogo/proveedores/nuevo"
                  className="text-slate-700 hover:text-slate-900 hover:underline"
                >
                  Ir a nuevo proveedor
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  return <EditarProveedorClient proveedor={proveedor} />;
}
