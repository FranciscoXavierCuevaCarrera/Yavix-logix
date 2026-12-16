"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { cerrarSesion } from "@/app/(auth)/login/actions";
import { MODULOS } from "@/components/layout/modulos";
import { modulosPermitidos, type Rol } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export function Sidebar({ rol }: { rol: Rol }) {
  const pathname = usePathname();
  const permitidos = modulosPermitidos(rol);

  const modulosVisibles = MODULOS.filter((modulo) =>
    permitidos.includes(modulo.id)
  );

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center border-b border-slate-200 px-6">
        <Link href="/" className="flex flex-col">
          <span className="text-lg font-bold tracking-tight text-slate-900">
            Yavix-Logix
          </span>
          <span className="text-xs font-medium text-slate-500">
            Control Logístico
          </span>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {modulosVisibles.map((modulo) => {
          const Icono = modulo.icono;
          const activo =
  pathname === modulo.href || pathname.startsWith(`${modulo.href}/`);

          return (
            <Link
              key={modulo.id}
              href={modulo.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                activo
                  ? "bg-indigo-600 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              )}
            >
              <Icono className="h-4 w-4 shrink-0" />
              <span>{modulo.etiqueta}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <p className="px-3 pb-2 text-xs text-slate-500">Rol: {rol}</p>
        <form action={cerrarSesion}>
          <button
            type="submit"
            className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </form>
      </div>
    </aside>
  );
}