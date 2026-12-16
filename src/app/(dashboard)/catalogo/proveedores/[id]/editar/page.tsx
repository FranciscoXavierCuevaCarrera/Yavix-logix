import { Rol } from "@prisma/client";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { EditarProveedorClient } from "./editar-proveedor-client";

interface EditarProveedorPageProps {
  params: Promise<{ id: string }>;
}

async function EditarProveedorContent({ params }: EditarProveedorPageProps) {
  const [, { id }] = await Promise.all([
    requirePageAuth([Rol.ADMIN, Rol.COMPRAS]),
    params,
  ]);

  const proveedor = await prisma.proveedor.findUnique({
    where: { id },
    select: {
      id: true,
      ruc: true,
      razonSocial: true,
      contacto: true,
      email: true,
      telefono: true,
      activo: true,
    },
  });

  if (!proveedor) {
    notFound();
  }

  return <EditarProveedorClient id={proveedor.id} initialData={proveedor} />;
}

export default function EditarProveedorPage({
  params,
}: EditarProveedorPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando proveedor...
        </div>
      }
    >
      <EditarProveedorContent params={params} />
    </Suspense>
  );
}
