"use client";

import { useRouter } from "next/navigation";
import { AuditLogViewer } from "@/components/admin/audit-log-viewer";
import {
  type AdminLopdpPedidoRow,
  LopdpPanel,
} from "@/components/admin/lopdp-panel";
import { type AdminUserRow, UsersPanel } from "@/components/admin/users-panel";
import {
  type AdminBodegaRow,
  WarehousesPanel,
} from "@/components/admin/warehouses-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AuditLogQueryResult } from "@/lib/queries/audit-logs";

interface AdminTabsProps {
  activeTab: string;
  currentUserId: string;
  users: AdminUserRow[];
  bodegas: AdminBodegaRow[];
  auditData: AuditLogQueryResult;
  auditFilters: {
    modulo: string;
    accion: string;
    usuarioId: string;
  };
  lopdpPedidos: AdminLopdpPedidoRow[];
}

export function AdminTabs({
  activeTab,
  currentUserId,
  users,
  bodegas,
  auditData,
  auditFilters,
  lopdpPedidos,
}: AdminTabsProps) {
  const router = useRouter();

  const handleTabChange = (nextTab: string) => {
    if (nextTab === "usuarios") {
      router.push("/admin");
      return;
    }
    router.push(`/admin?tab=${nextTab}`);
  };

  const lopdpPendientes = lopdpPedidos.filter(
    (p) => !p.clienteAnonimizado
  ).length;

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
      <TabsList>
        <TabsTrigger value="usuarios">Usuarios ({users.length})</TabsTrigger>
        <TabsTrigger value="bodegas">
          Bodegas y Ubicaciones ({bodegas.length})
        </TabsTrigger>
        <TabsTrigger value="auditoria">
          Auditoría del Sistema ({auditData.total})
        </TabsTrigger>
        <TabsTrigger value="lopdp">
          Privacidad LOPDP ({lopdpPendientes})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="usuarios">
        <UsersPanel
          users={users}
          bodegas={bodegas.map((b) => ({
            id: b.id,
            codigo: b.codigo,
            nombre: b.nombre,
            activa: b.activa,
          }))}
          currentUserId={currentUserId}
        />
      </TabsContent>

      <TabsContent value="bodegas">
        <WarehousesPanel bodegas={bodegas} />
      </TabsContent>

      <TabsContent value="auditoria">
        <AuditLogViewer
          data={auditData}
          currentFilters={auditFilters}
          basePath="/admin"
          preserveTab="auditoria"
        />
      </TabsContent>

      <TabsContent value="lopdp">
        <LopdpPanel pedidos={lopdpPedidos} />
      </TabsContent>
    </Tabs>
  );
}
