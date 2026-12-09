"use client";

import { ChevronLeft, ChevronRight, Filter, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RolBadge } from "@/components/badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AuditLogQueryResult } from "@/lib/queries/audit-logs";

const MODULOS_AUDITORIA = [
  "USUARIOS",
  "CATALOGO",
  "INVENTARIO",
  "REPORTES",
  "SEGURIDAD_LOPDP",
] as const;

interface AuditLogViewerProps {
  data: AuditLogQueryResult;
  currentFilters: {
    modulo: string;
    accion: string;
    usuarioId: string;
  };
  basePath: string;
  preserveTab?: string;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("es-EC", {
    dateStyle: "short",
    timeStyle: "medium",
    hour12: false,
  }).format(date);
}

export function AuditLogViewer({
  data,
  currentFilters,
  basePath,
  preserveTab,
}: AuditLogViewerProps) {
  const router = useRouter();
  const [modulo, setModulo] = useState(currentFilters.modulo || "ALL");
  const [accion, setAccion] = useState(currentFilters.accion || "");
  const [usuarioId, setUsuarioId] = useState(
    currentFilters.usuarioId || "ALL"
  );

  const navigateWithFilters = (next: {
    modulo?: string;
    accion?: string;
    usuarioId?: string;
    page?: number;
  }) => {
    const params = new URLSearchParams();
    if (preserveTab) {
      params.set("tab", preserveTab);
    }

    const targetModulo = next.modulo ?? modulo;
    const targetAccion = next.accion ?? accion;
    const targetUsuarioId = next.usuarioId ?? usuarioId;
    const targetPage = next.page ?? 1;

    if (targetModulo && targetModulo !== "ALL") {
      params.set("modulo", targetModulo);
    }
    if (targetAccion.trim()) {
      params.set("accion", targetAccion.trim());
    }
    if (targetUsuarioId && targetUsuarioId !== "ALL") {
      params.set("usuarioId", targetUsuarioId);
    }
    if (targetPage > 1) {
      params.set("page", String(targetPage));
    }

    const queryString = params.toString();
    router.push(queryString ? `${basePath}?${queryString}` : basePath);
  };

  const handleReset = () => {
    setModulo("ALL");
    setAccion("");
    setUsuarioId("ALL");
    const params = new URLSearchParams();
    if (preserveTab) {
      params.set("tab", preserveTab);
    }
    const queryString = params.toString();
    router.push(queryString ? `${basePath}?${queryString}` : basePath);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-end">
        <div className="w-full space-y-1 lg:w-52">
          <label className="text-xs font-medium text-slate-600">Módulo</label>
          <Select
            value={modulo}
            onValueChange={(val) => setModulo(val ?? "ALL")}
          >
            <SelectTrigger className="w-full bg-white">
              <SelectValue placeholder="Todos los módulos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos los módulos</SelectItem>
              {MODULOS_AUDITORIA.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full space-y-1 lg:w-64">
          <label className="text-xs font-medium text-slate-600">Usuario</label>
          <Select
            value={usuarioId}
            onValueChange={(val) => setUsuarioId(val ?? "ALL")}
          >
            <SelectTrigger className="w-full bg-white">
              <SelectValue placeholder="Todos los usuarios" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos los usuarios</SelectItem>
              {data.usuarios.map((u) => (
                <SelectItem key={u.id} value={u.id}>
                  {u.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full flex-1 space-y-1">
          <label className="text-xs font-medium text-slate-600">Acción</label>
          <Input
            value={accion}
            onChange={(e) => setAccion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                navigateWithFilters({ page: 1 });
              }
            }}
            placeholder="Ej. CAMBIO_ROL, CAMBIO_COSTO_PRECIO..."
            className="bg-white font-mono text-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            onClick={() => navigateWithFilters({ page: 1 })}
            className="gap-1.5 bg-slate-900 text-white hover:bg-slate-800"
          >
            <Filter className="size-3.5" />
            Filtrar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Limpiar
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Fecha / Hora</TableHead>
              <TableHead>Usuario</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Módulo</TableHead>
              <TableHead>Acción</TableHead>
              <TableHead>Entidad</TableHead>
              <TableHead>Detalle</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No existen registros de auditoría para los filtros seleccionados.
                </TableCell>
              </TableRow>
            ) : (
              data.rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {formatTimestamp(row.createdAt)}
                  </TableCell>
                  <TableCell>
                    <p className="text-sm font-medium text-slate-900">
                      {row.usuario.nombre}
                    </p>
                    <p className="text-xs text-slate-500">{row.usuario.email}</p>
                  </TableCell>
                  <TableCell>
                    <RolBadge rol={row.rol} />
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold text-slate-800">
                    {row.modulo}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-800">
                    {row.accion}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-600 tabular-nums">
                    {row.entidad ? (
                      <div>
                        <span className="font-medium text-slate-800">
                          {row.entidad}
                        </span>
                        {row.entidadId ? (
                          <div className="text-[11px] text-slate-400">
                            {row.entidadId}
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="max-w-xs">
                    {row.detalleJson ? (
                      <pre className="overflow-x-auto rounded bg-slate-50 p-1.5 font-mono text-[11px] text-slate-700">
                        {row.detalleJson}
                      </pre>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm sm:flex-row">
        <p className="text-xs text-slate-600">
          Mostrando{" "}
          <span className="font-mono font-semibold tabular-nums">
            {data.rows.length}
          </span>{" "}
          de{" "}
          <span className="font-mono font-semibold tabular-nums">
            {data.total}
          </span>{" "}
          eventos registrados
        </p>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={data.page <= 1}
            onClick={() => navigateWithFilters({ page: data.page - 1 })}
            className="gap-1"
          >
            <ChevronLeft className="size-4" />
            Anterior
          </Button>
          <span className="font-mono text-xs text-slate-700 tabular-nums">
            Página {data.page} / {data.totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={data.page >= data.totalPages}
            onClick={() => navigateWithFilters({ page: data.page + 1 })}
            className="gap-1"
          >
            Siguiente
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
