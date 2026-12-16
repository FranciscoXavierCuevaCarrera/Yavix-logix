
import { redirect } from "next/navigation";
import { obtenerRolActual } from "@/lib/session";
import { puedeVerModulo } from "@/lib/permissions";
import PedidosClient from "./pedidos-client";

export default async function PedidosPage() {
  const rol = await obtenerRolActual();

  if (!rol) {
    redirect("/login");
  }

  if (!puedeVerModulo(rol, "pedidos")) {
    redirect("/catalogo");
  }

  return <PedidosClient />;
}
