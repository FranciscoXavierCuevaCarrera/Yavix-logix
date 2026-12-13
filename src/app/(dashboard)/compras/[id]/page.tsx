
import { redirect } from "next/navigation";

import { obtenerRolActual } from "@/lib/session";
import { puedeVerModulo } from "@/lib/permissions";

import CompraDetalle from "../compra-detalle";

type DetalleCompraPageProps = {
  params: Promise<{ id: string }>;
};

export default async function DetalleCompraPage({
  params,
}: DetalleCompraPageProps) {
  const rol = await obtenerRolActual();

  if (!rol) {
    redirect("/login");
  }

  if (!puedeVerModulo(rol, "compras")) {
    redirect("/catalogo");
  }

  const { id } = await params;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Detalle de compra</h1>
        <p className="text-muted-foreground">
          Consulta los datos y el estado de la orden de compra.
        </p>
      </div>

      <CompraDetalle id={id} />
    </div>
  );
}
