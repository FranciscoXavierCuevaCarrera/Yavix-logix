
import { redirect } from "next/navigation";
import { obtenerRolActual } from "@/lib/session";
import { puedeVerModulo } from "@/lib/permissions";
import DespachosClient from "./despachos-client";

export default async function DespachosPage() {
  const rol = await obtenerRolActual();

  if (!rol) {
    redirect("/login");
  }

  if (!puedeVerModulo(rol, "despachos")) {
    redirect("/catalogo");
  }

  return <DespachosClient />;
}
