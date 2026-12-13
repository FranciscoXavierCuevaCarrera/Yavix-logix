import { redirect } from "next/navigation";
import { puedeVerModulo } from "@/lib/permissions";
import { obtenerRolActual } from "@/lib/session";
import { obtenerUsuarios } from "@/lib/services/usuarios.service";
import { AdminUsuarios } from "./admin-usuarios";

export default async function AdminPage() {
  // Solo ADMIN. El middleware todavía no está activo, así que se comprueba aquí.
  const rol = await obtenerRolActual();

  if (rol === null || !puedeVerModulo(rol, "admin")) {
    redirect("/catalogo");
  }

  const usuarios = await obtenerUsuarios();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-slate-900">Admin</h1>
      <AdminUsuarios usuariosIniciales={usuarios} />
    </div>
  );
}