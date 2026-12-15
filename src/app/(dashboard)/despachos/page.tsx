import { redirect } from "next/navigation";
import { obtenerSesionActual } from "@/lib/session";
import { puedeVerModulo } from "@/lib/permissions";
import DespachosClient from "./despachos-client";

export default async function DespachosPage() {
  const sesion = await obtenerSesionActual();

  if (!sesion) {
    redirect("/login");
  }

  if (!puedeVerModulo(sesion.rol, "despachos")) {
    redirect("/catalogo");
  }

  return <DespachosClient />;
}
