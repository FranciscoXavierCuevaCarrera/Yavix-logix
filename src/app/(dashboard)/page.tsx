import { AlertCircle, ArrowRight, ShieldCheck, Warehouse } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { RolBadge } from "@/components/badges";
import { requirePageAuth } from "@/lib/auth-guard";
import { getAuthorizedNavItems } from "@/lib/navigation";

interface DashboardPageProps {
  searchParams: Promise<{
    error?: string;
  }>;
}

async function DashboardContent({ searchParams }: DashboardPageProps) {
  const [user, params] = await Promise.all([requirePageAuth(), searchParams]);
  const authorizedModules = getAuthorizedNavItems(user.rol).filter(
    (item) => item.href !== "/"
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {params.error === "forbidden" ? (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="size-4 shrink-0 text-rose-600" />
          <span>
            No tienes permisos para acceder al módulo solicitado según tu rol{" "}
            <strong>{user.rol}</strong>.
          </span>
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
              <ShieldCheck className="size-4 text-emerald-700" />
              Sesión verificada en PostgreSQL
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Bienvenido, {user.nombre}
            </h1>
            <p className="text-sm text-slate-600">
              Acceso operativo habilitado conforme a la matriz RBAC del sistema.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <RolBadge rol={user.rol} className="px-3 py-1 text-xs" />
            {user.bodegaCodigo ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-800 tabular-nums">
                <Warehouse className="size-3.5" />
                {user.bodegaCodigo}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                Alcance multi-bodega
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Módulos autorizados
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {authorizedModules.map((mod) => (
            <Link
              key={mod.href}
              href={mod.href}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-400 hover:bg-slate-50/60"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900">
                    {mod.label}
                  </h3>
                  <ArrowRight className="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700" />
                </div>
                <p className="text-sm text-slate-600">{mod.description}</p>
              </div>
              <p className="mt-4 font-mono text-xs text-slate-400 tabular-nums">
                {mod.href}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function DashboardPage({ searchParams }: DashboardPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando panel principal...
        </div>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
