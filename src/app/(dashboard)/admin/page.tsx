import { EstadoPedido, EstadoRMA, Rol } from "@prisma/client";
import { Settings } from "lucide-react";
import { Suspense } from "react";
import { AdminTabs } from "@/components/admin/admin-tabs";
import type { AdminLopdpPedidoRow } from "@/components/admin/lopdp-panel";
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

const VALID_TABS = new Set(["usuarios", "bodegas", "auditoria", "lopdp"]);

async function AdminContent({ searchParams }: AdminPageProps) {
  const [actor, params] = await Promise.all([
    requirePageAuth([Rol.ADMIN]),
    searchParams,
  ]);

  const activeTab =
    params.tab && VALID_TABS.has(params.tab) ? params.tab : "usuarios";
  const page = Number.parseInt(params.page ?? "1", 10);
  const safePage = Number.isNaN(page) || page < 1 ? 1 : page;

  const openRmaStates: EstadoRMA[] = [
    EstadoRMA.RECIBIDO_CLIENTE,
    EstadoRMA.EN_DIAGNOSTICO,
    EstadoRMA.ENVIADO_PROVEEDOR,
  ];

  const [rawUsers, rawBodegas, auditData, rawPedidosLopdp] = await Promise.all([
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
    prisma.pedidoVenta.findMany({
      orderBy: [{ clienteAnonimizado: "asc" }, { createdAt: "desc" }],
      take: 100,
      select: {
        id: true,
        codigo: true,
        estado: true,
        clienteNombre: true,
        clienteDocumento: true,
        clienteAnonimizado: true,
        fechaDespacho: true,
        createdAt: true,
        bodega: {
          select: {
            codigo: true,
          },
        },
        unidades: {
          select: {
            fechaFinGarantiaCliente: true,
            casosRMAOriginal: {
              where: { estado: { in: openRmaStates } },
              select: { id: true },
            },
            casosRMAReemplazo: {
              where: { estado: { in: openRmaStates } },
              select: { id: true },
            },
          },
        },
      },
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
  const now = new Date();

  const lopdpPedidos: AdminLopdpPedidoRow[] = rawPedidosLopdp.map((p) => {
    const fechaBase = p.fechaDespacho ?? p.createdAt;
    const fechaFinRetencion = new Date(fechaBase.getTime());
    fechaFinRetencion.setFullYear(fechaFinRetencion.getFullYear() + 7);
    const plazoRetencionCumplido = fechaFinRetencion <= now;

    let garantiaVigenteMax: Date | null = null;
    let casosRMAAbiertos = 0;

    for (const unidad of p.unidades) {
      if (
        unidad.fechaFinGarantiaCliente &&
        unidad.fechaFinGarantiaCliente > now &&
        (!garantiaVigenteMax ||
          unidad.fechaFinGarantiaCliente > garantiaVigenteMax)
      ) {
        garantiaVigenteMax = unidad.fechaFinGarantiaCliente;
      }
      casosRMAAbiertos +=
        unidad.casosRMAOriginal.length + unidad.casosRMAReemplazo.length;
    }

    const estadoCerrado =
      p.estado === EstadoPedido.DESPACHADO ||
      p.estado === EstadoPedido.CANCELADO;

    let razonBloqueo: string | null = null;
    if (!estadoCerrado) {
      razonBloqueo = `Pedido en estado ${p.estado}`;
    } else if (casosRMAAbiertos > 0) {
      razonBloqueo = `${casosRMAAbiertos} RMA abierto(s)`;
    } else if (garantiaVigenteMax) {
      razonBloqueo = "Garantía cliente vigente";
    }

    const doc = p.clienteDocumento;
    const maskedDoc = p.clienteAnonimizado
      ? doc
      : doc.length > 4
        ? `${"*".repeat(doc.length - 4)}${doc.slice(-4)}`
        : "****";

    return {
      id: p.id,
      codigo: p.codigo,
      bodegaCodigo: p.bodega.codigo,
      estado: p.estado,
      clienteNombre: p.clienteNombre,
      clienteDocumentoEnmascarado: maskedDoc,
      clienteAnonimizado: p.clienteAnonimizado,
      fechaBaseIso: fechaBase.toISOString(),
      fechaFinRetencionIso: fechaFinRetencion.toISOString(),
      plazoRetencionCumplido,
      garantiaVigenteHastaIso: garantiaVigenteMax
        ? garantiaVigenteMax.toISOString()
        : null,
      casosRMAAbiertos,
      unidadesCount: p.unidades.length,
      bloqueadoOperativamente: razonBloqueo !== null,
      razonBloqueo,
    };
  });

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
        lopdpPedidos={lopdpPedidos}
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
