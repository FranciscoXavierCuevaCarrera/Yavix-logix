
import { redirect } from "next/navigation";
import { obtenerRolActual } from "@/lib/session";
import { puedeVerModulo } from "@/lib/permissions";
import CompraForm from "../compra-form";

export default async function NuevaCompraPage() {
  const rol = await obtenerRolActual();

  if (!rol) {
    redirect("/login");
  }

  if (!puedeVerModulo(rol, "compras")) {
    redirect("/catalogo");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Crear orden de compra</h1>
        <p className="text-muted-foreground">
          Registra una nueva orden de compra.
        </p>
      </div>

      <CompraForm />
    </div>
  );
}
