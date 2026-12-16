import { Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { NuevoProductoClient } from "./nuevo-producto-client";

async function NuevoProductoProtected() {
  await requirePageAuth([Rol.ADMIN, Rol.COMPRAS]);
  return <NuevoProductoClient />;
}

export default function NuevoProductoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando formulario de producto...
        </div>
      }
    >
      <NuevoProductoProtected />
    </Suspense>
  );
}
