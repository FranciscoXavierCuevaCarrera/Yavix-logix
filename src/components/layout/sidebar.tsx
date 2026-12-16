"use client";

import { LogOut, Warehouse } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/actions/auth.actions";
import { RolBadge } from "@/components/badges";
import { MODULOS } from "@/components/layout/modulos";
import type { AuthenticatedUser } from "@/lib/auth-guard";
import { modulosPermitidos } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export function Sidebar({ user }: { user: AuthenticatedUser }) {
  const pathname = usePathname();
  const permitidos = modulosPermitidos(user.rol);

  const modulosVisibles = MODULOS.filter((modulo) => {
    if (!permitidos.includes(modulo.id)) {
      return false;
    }
    // ADMIN ya cuenta con la pestaña de Auditoría en /admin y acceso directo a /admin/auditoria;
    // mostramos Auditoría en barra lateral también para GERENTE y ADMIN.
    return true;
  });

  const isActive = (href: string): boolean => {
    if (href === "/admin") {
      return (
        pathname === "/admin" ||
        (pathname.startsWith("/admin/") &&
          !pathname.startsWith("/admin/auditoria"))
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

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

      <nav
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        aria-label="Navegación principal"
      >
        {modulosVisibles.map((modulo) => {
          const Icono = modulo.icono;
          const activo = isActive(modulo.href);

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
        <div className="mb-3 space-y-1.5 px-2">
          <p className="truncate text-sm font-medium text-slate-900">
            {user.nombre}
          </p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <RolBadge rol={user.rol} />
            {user.bodegaCodigo ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-800 tabular-nums">
                <Warehouse className="size-3" aria-hidden="true" />
                {user.bodegaCodigo}
              </span>
            ) : null}
          </div>
        </div>

        <form action={logoutAction}>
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
