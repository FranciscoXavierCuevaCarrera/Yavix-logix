import { Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { NuevoProveedorClient } from "./nuevo-proveedor-client";

async function NuevoProveedorProtected() {
  await requirePageAuth([Rol.ADMIN, Rol.COMPRAS]);
  return <NuevoProveedorClient />;
}

export default function NuevoProveedorPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando formulario de proveedor...
        </div>
      }
    >
      <NuevoProveedorProtected />
    </Suspense>
  );
}
