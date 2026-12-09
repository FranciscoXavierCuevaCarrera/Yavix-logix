import { Rol } from "@prisma/client";
import { Settings } from "lucide-react";
import { Suspense } from "react";
import { AdminTabs } from "@/components/admin/admin-tabs";
import type { AdminUserRow } from "@/components/admin/users-panel";
import type { AdminBodegaRow } from "@/components/admin/warehouses-panel";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { queryAuditLogs } from "@/lib/queries/audit-logs";

interface AdminPageProps {
  searchParams: Promise<{
    tab?: string;
    modulo?: string;
    accion?: string;
    usuarioId?: string;
    page?: string;
  }>;
}

const VALID_TABS = new Set(["usuarios", "bodegas", "auditoria"]);

async function AdminContent({ searchParams }: AdminPageProps) {
  const [actor, params] = await Promise.all([
    requirePageAuth([Rol.ADMIN]),
    searchParams,
  ]);

  const activeTab =
    params.tab && VALID_TABS.has(params.tab) ? params.tab : "usuarios";
  const page = Number.parseInt(params.page ?? "1", 10);
  const safePage = Number.isNaN(page) || page < 1 ? 1 : page;

  const [rawUsers, rawBodegas, auditData] = await Promise.all([
    prisma.usuario.findMany({
      orderBy: [{ activo: "desc" }, { nombre: "asc" }],
      select: {
        id: true,
        nombre: true,
        email: true,
        rol: true,
        activo: true,
        bodegaId: true,
        lastActivityAt: true,
        bodega: {
          select: {
            codigo: true,
            nombre: true,
          },
        },
      },
    }),
    prisma.bodega.findMany({
      orderBy: { codigo: "asc" },
      select: {
        id: true,
        codigo: true,
        nombre: true,
        direccion: true,
        activa: true,
        ubicaciones: {
          orderBy: { codigo: "asc" },
          select: {
            id: true,
            codigo: true,
          },
        },
      },
    }),
    queryAuditLogs({
      modulo: params.modulo,
      accion: params.accion,
      usuarioId: params.usuarioId,
      page: safePage,
    }),
  ]);

  const users: AdminUserRow[] = rawUsers.map((u) => ({
    id: u.id,
    nombre: u.nombre,
    email: u.email,
    rol: u.rol,
    activo: u.activo,
    bodegaId: u.bodegaId,
    bodegaCodigo: u.bodega?.codigo ?? null,
    bodegaNombre: u.bodega?.nombre ?? null,
    lastActivityAt: u.lastActivityAt.toISOString(),
  }));

  const bodegas: AdminBodegaRow[] = rawBodegas;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
          <Settings className="size-4 text-slate-700" />
          Administración del Sistema
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Usuarios, Bodegas y Auditoría
        </h1>
        <p className="text-sm text-slate-600">
          Gestión centralizada de accesos RBAC, sedes operativas y trazabilidad administrativa.
        </p>
      </div>

      <AdminTabs
        activeTab={activeTab}
        currentUserId={actor.id}
        users={users}
        bodegas={bodegas}
        auditData={auditData}
        auditFilters={{
          modulo: params.modulo ?? "ALL",
          accion: params.accion ?? "",
          usuarioId: params.usuarioId ?? "ALL",
        }}
      />
    </div>
  );
}

export default function AdminPage({ searchParams }: AdminPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando panel de administración...
        </div>
      }
    >
      <AdminContent searchParams={searchParams} />
    </Suspense>
  );
}
