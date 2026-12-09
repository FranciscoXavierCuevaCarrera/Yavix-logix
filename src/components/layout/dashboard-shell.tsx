"use client";

import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  ScanBarcode,
  ScrollText,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Warehouse,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { logoutAction } from "@/actions/auth.actions";
import { RolBadge } from "@/components/badges";
import { Button } from "@/components/ui/button";
import type { AuthenticatedUser } from "@/lib/auth-guard";
import type { NavIconKey, NavItemConfig } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<NavIconKey, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  inventario: Boxes,
  compras: ShoppingCart,
  recepcion: ScanBarcode,
  traslados: ArrowLeftRight,
  pedidos: ClipboardList,
  despachos: PackageCheck,
  postventa: ShieldAlert,
  reportes: BarChart3,
  admin: Settings,
  auditoria: ScrollText,
};

interface DashboardShellProps {
  user: AuthenticatedUser;
  navItems: readonly NavItemConfig[];
  children: ReactNode;
}

export function DashboardShell({
  user,
  navItems,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActiveRoute = (href: string): boolean => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navegación principal">
      {navItems.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const active = isActiveRoute(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-slate-900 text-white"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-1 bg-slate-50">
      {/* Sidebar escritorio */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Boxes className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
              Yavix-Logix
            </p>
            <p className="truncate text-[11px] text-slate-500">
              Operaciones & Trazabilidad
            </p>
          </div>
        </div>

        {renderNavLinks()}

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 space-y-1.5">
            <p className="truncate text-sm font-medium text-slate-900">
              {user.nombre}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <RolBadge rol={user.rol} />
              {user.bodegaCodigo ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-800 tabular-nums">
                  <Warehouse className="size-3" />
                  {user.bodegaCodigo}
                </span>
              ) : null}
            </div>
          </div>

          <form action={logoutAction}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2 border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="size-4" />
              Cerrar sesión
            </Button>
          </form>
        </div>
      </aside>

      {/* Drawer móvil */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <div className="flex items-center gap-2">
                <Boxes className="size-5 text-slate-900" />
                <span className="text-sm font-semibold text-slate-900">
                  Yavix-Logix
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Cerrar menú"
              >
                <X className="size-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileMenuOpen(false))}
            <div className="border-t border-slate-200 p-4">
              <form action={logoutAction}>
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  className="w-full justify-start gap-2"
                >
                  <LogOut className="size-4" />
                  Cerrar sesión
                </Button>
              </form>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Contenido principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="size-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Sistema de Logística
              </p>
              <p className="text-sm font-semibold text-slate-900">
                {user.bodegaNombre
                  ? `Bodega asignada: ${user.bodegaNombre}`
                  : "Cobertura multi-bodega"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-900">
                {user.nombre}
              </p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <RolBadge rol={user.rol} />
            {user.bodegaCodigo ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 tabular-nums">
                {user.bodegaCodigo}
              </span>
            ) : null}
            <form action={logoutAction} className="hidden sm:block">
              <Button
                type="submit"
                variant="ghost"
                size="icon-sm"
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut className="size-4 text-slate-600" />
              </Button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
