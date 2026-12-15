
import { redirect } from "next/navigation";
import { obtenerRolActual } from "@/lib/session";
import { puedeVerModulo } from "@/lib/permissions";
import TrasladosClient from "./traslados-client";

export default async function TrasladosPage() {
  const rol = await obtenerRolActual();

  if (!rol) {
    redirect("/login");
  }

  if (!puedeVerModulo(rol, "traslados")) {
    redirect("/catalogo");
  }

  return <TrasladosClient />;
}
