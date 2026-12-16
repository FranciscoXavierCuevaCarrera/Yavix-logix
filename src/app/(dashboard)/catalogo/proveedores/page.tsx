import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { puedeHacer } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { ProveedoresClient } from "./proveedores-client";

async function ProveedoresContent() {
  const user = await requirePageAuth();
  const canEdit = puedeHacer(user.rol, "proveedores_gestionar");

  const proveedores = await prisma.proveedor.findMany({
    orderBy: [{ activo: "desc" }, { razonSocial: "asc" }],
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

  return <ProveedoresClient proveedores={proveedores} canEdit={canEdit} />;
}

export default function CatalogoProveedoresPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando proveedores...
        </div>
      }
    >
      <ProveedoresContent />
    </Suspense>
  );
}
