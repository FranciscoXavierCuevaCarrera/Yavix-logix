"use client";

import type { EstadoOrdenCompra } from "@prisma/client";
import { CheckCircle2, Eye, Plus, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  aprobarOrdenCompraAction,
  cancelarOrdenCompraAction,
} from "@/actions/compras.actions";
import { EstadoOrdenCompraBadge } from "@/components/badges";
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

export interface ComprasOrdenRow {
  id: string;
  codigo: string;
  estado: EstadoOrdenCompra;
  proveedorRazonSocial: string;
  proveedorRuc: string;
  bodegaCodigo: string;
  bodegaNombre: string;
  creadoPorNombre: string;
  totalLineas: number;
  totalOrdenadas: number;
  totalRecibidas: number;
  montoTotal: string;
  createdAt: string;
}

interface OrdersPanelProps {
  ordenes: ComprasOrdenRow[];
  canEdit: boolean;
}

export function OrdersPanel({ ordenes, canEdit }: OrdersPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<string>("TODOS");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const filtered = ordenes.filter((oc) => {
    if (estadoFiltro !== "TODOS" && oc.estado !== estadoFiltro) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      oc.codigo.toLowerCase().includes(q) ||
      oc.proveedorRazonSocial.toLowerCase().includes(q) ||
      oc.proveedorRuc.toLowerCase().includes(q) ||
      oc.bodegaCodigo.toLowerCase().includes(q) ||
      oc.bodegaNombre.toLowerCase().includes(q)
    );
  });

  const handleAprobar = (orden: ComprasOrdenRow) => {
    if (!canEdit) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await aprobarOrdenCompraAction({ id: orden.id });
      if (!result.ok) {
        setFeedback({ type: "error", text: result.error });
        return;
      }
      setFeedback({
        type: "success",
        text: result.message ?? `Orden ${orden.codigo} aprobada.`,
      });
      router.refresh();
    });
  };

  const handleCancelar = (orden: ComprasOrdenRow) => {
    if (!canEdit) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await cancelarOrdenCompraAction({ id: orden.id });
      if (!result.ok) {
        setFeedback({ type: "error", text: result.error });
        return;
      }
      setFeedback({
        type: "success",
        text: result.message ?? `Orden ${orden.codigo} cancelada.`,
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:max-w-sm">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código OC, proveedor, RUC o bodega..."
              className="bg-white"
            />
          </div>

          <Select value={estadoFiltro} onValueChange={(v) => setEstadoFiltro(v ?? "TODOS")}>
            <SelectTrigger className="w-full bg-white sm:w-48">
              <SelectValue placeholder="Filtrar por estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos los estados</SelectItem>
              <SelectItem value="BORRADOR">Borrador</SelectItem>
              <SelectItem value="APROBADA">Aprobada</SelectItem>
              <SelectItem value="PARCIAL">Parcial</SelectItem>
              <SelectItem value="COMPLETADA">Completada</SelectItem>
              <SelectItem value="CERRADA_PARCIAL">Cerrada parcial</SelectItem>
              <SelectItem value="CANCELADA">Cancelada</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {canEdit ? (
          <Link
            href="/compras/nueva"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
          >
            <Plus className="size-4" />
            Nueva orden de compra
          </Link>
        ) : null}
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
              : "rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Código</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Bodega Destino</TableHead>
              <TableHead className="text-right">Unidades (Rec/Ord)</TableHead>
              <TableHead className="text-right">Total (USD)</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No se encontraron órdenes de compra.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((oc) => {
                const canApprove = canEdit && oc.estado === "BORRADOR";
                const canCancel =
                  canEdit &&
                  (oc.estado === "BORRADOR" || oc.estado === "APROBADA") &&
                  oc.totalRecibidas === 0;

                return (
                  <TableRow key={oc.id}>
                    <TableCell className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      <Link
                        href={`/compras/${oc.id}`}
                        className="text-indigo-700 hover:underline"
                      >
                        {oc.codigo}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-900">
                        {oc.proveedorRazonSocial}
                      </p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums">
                        RUC {oc.proveedorRuc}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                        {oc.bodegaCodigo}
                      </p>
                      <p className="text-xs text-slate-500">
                        {oc.bodegaNombre}
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-800 tabular-nums">
                      {oc.totalRecibidas} / {oc.totalOrdenadas}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      ${oc.montoTotal}
                    </TableCell>
                    <TableCell>
                      <EstadoOrdenCompraBadge estado={oc.estado} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-600 tabular-nums">
                      {new Date(oc.createdAt).toLocaleDateString("es-EC")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/compras/${oc.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="size-3.5" />
                          Ver
                        </Link>
                        {canApprove ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleAprobar(oc)}
                            className="gap-1 border-blue-200 text-blue-700 hover:bg-blue-50"
                          >
                            <CheckCircle2 className="size-3.5" />
                            Aprobar
                          </Button>
                        ) : null}
                        {canCancel ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleCancelar(oc)}
                            className="gap-1 border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            <XCircle className="size-3.5" />
                            Cancelar
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
