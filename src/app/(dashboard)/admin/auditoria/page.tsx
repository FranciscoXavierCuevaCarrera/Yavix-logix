import { Rol } from "@prisma/client";
import { ScrollText } from "lucide-react";
import { Suspense } from "react";
import { AuditLogViewer } from "@/components/admin/audit-log-viewer";
import { requirePageAuth } from "@/lib/auth-guard";
import { queryAuditLogs } from "@/lib/queries/audit-logs";

interface AuditoriaPageProps {
  searchParams: Promise<{
    modulo?: string;
    accion?: string;
    usuarioId?: string;
    page?: string;
  }>;
}

async function AuditoriaContent({ searchParams }: AuditoriaPageProps) {
  await requirePageAuth([Rol.ADMIN, Rol.GERENTE]);
  const params = await searchParams;
  const page = Number.parseInt(params.page ?? "1", 10);
  const safePage = Number.isNaN(page) || page < 1 ? 1 : page;

  const data = await queryAuditLogs({
    modulo: params.modulo,
    accion: params.accion,
    usuarioId: params.usuarioId,
    page: safePage,
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <ScrollText className="size-4 text-slate-700" />
            Registro Inmutable del Sistema
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Auditoría del Sistema (LogAuditoriaSistema)
          </h1>
          <p className="text-sm text-slate-600">
            Consulta de eventos críticos de usuarios, costos/precios, inventario, reportes y LOPDP.
          </p>
        </div>
      </div>

      <AuditLogViewer
        data={data}
        currentFilters={{
          modulo: params.modulo ?? "ALL",
          accion: params.accion ?? "",
          usuarioId: params.usuarioId ?? "ALL",
        }}
        basePath="/admin/auditoria"
      />
    </div>
  );
}

export default function AuditoriaPage({ searchParams }: AuditoriaPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando registros de auditoría...
        </div>
      }
    >
      <AuditoriaContent searchParams={searchParams} />
    </Suspense>
  );
}
