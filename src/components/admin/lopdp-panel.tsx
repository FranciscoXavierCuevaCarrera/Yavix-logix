"use client";

import type { EstadoPedido } from "@prisma/client";
import { AlertTriangle, CheckCircle2, Lock, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { anonimizarPedidoLopdpAction } from "@/actions/admin.actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export interface AdminLopdpPedidoRow {
  id: string;
  codigo: string;
  bodegaCodigo: string;
  estado: EstadoPedido;
  clienteNombre: string;
  clienteDocumentoEnmascarado: string;
  clienteAnonimizado: boolean;
  fechaBaseIso: string;
  fechaFinRetencionIso: string;
  plazoRetencionCumplido: boolean;
  garantiaVigenteHastaIso: string | null;
  casosRMAAbiertos: number;
  unidadesCount: number;
  bloqueadoOperativamente: boolean;
  razonBloqueo: string | null;
}

interface LopdpPanelProps {
  pedidos: AdminLopdpPedidoRow[];
}

export function LopdpPanel({ pedidos }: LopdpPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [filterEstado, setFilterEstado] = useState<string>("TODOS");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [selectedPedido, setSelectedPedido] =
    useState<AdminLopdpPedidoRow | null>(null);
  const [motivo, setMotivo] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [excepcionLegal, setExcepcionLegal] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const stats = useMemo(() => {
    const anonimizados = pedidos.filter((p) => p.clienteAnonimizado).length;
    const elegiblesDirectos = pedidos.filter(
      (p) =>
        !p.clienteAnonimizado &&
        !p.bloqueadoOperativamente &&
        p.plazoRetencionCumplido
    ).length;
    const enRetencion = pedidos.filter(
      (p) =>
        !p.clienteAnonimizado &&
        !p.bloqueadoOperativamente &&
        !p.plazoRetencionCumplido
    ).length;
    const bloqueados = pedidos.filter(
      (p) => !p.clienteAnonimizado && p.bloqueadoOperativamente
    ).length;

    return {
      total: pedidos.length,
      anonimizados,
      elegiblesDirectos,
      enRetencion,
      bloqueados,
    };
  }, [pedidos]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pedidos.filter((item) => {
      if (filterEstado === "ANONIMIZADOS" && !item.clienteAnonimizado) {
        return false;
      }
      if (
        filterEstado === "ELEGIBLES" &&
        (item.clienteAnonimizado ||
          item.bloqueadoOperativamente ||
          !item.plazoRetencionCumplido)
      ) {
        return false;
      }
      if (
        filterEstado === "PENDIENTES" &&
        (item.clienteAnonimizado || item.bloqueadoOperativamente)
      ) {
        return false;
      }
      if (
        filterEstado === "BLOQUEADOS" &&
        (item.clienteAnonimizado || !item.bloqueadoOperativamente)
      ) {
        return false;
      }

      if (!q) return true;
      return (
        item.codigo.toLowerCase().includes(q) ||
        item.clienteNombre.toLowerCase().includes(q) ||
        item.bodegaCodigo.toLowerCase().includes(q)
      );
    });
  }, [pedidos, search, filterEstado]);

  function openDialog(pedido: AdminLopdpPedidoRow) {
    setSelectedPedido(pedido);
    setMotivo("");
    setConfirmText("");
    setExcepcionLegal(false);
    setDialogError(null);
  }

  function closeDialog() {
    if (isPending) return;
    setSelectedPedido(null);
    setDialogError(null);
  }

  function handleConfirmAnonymize() {
    if (!selectedPedido) return;
    setDialogError(null);

    startTransition(async () => {
      const res = await anonimizarPedidoLopdpAction({
        pedidoId: selectedPedido.id,
        motivo,
        confirmacion: confirmText,
        confirmacionExcepcionLegal: excepcionLegal,
      });

      if (!res.ok) {
        setDialogError(res.error);
        return;
      }

      setFeedback({
        type: "success",
        text: res.message ?? `Pedido ${selectedPedido.codigo} anonimizado.`,
      });
      setSelectedPedido(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-700" />
          <div className="space-y-1">
            <p className="font-semibold">
              Política de Anonimización LOPDP y Retención Tributaria SRI (7 años)
            </p>
            <p className="text-xs leading-relaxed text-amber-900">
              La anonimización reemplaza de forma irreversible{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                clienteNombre
              </code>
              ,{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                clienteDocumento
              </code>
              ,{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                clienteTelefono
              </code>{" "}
              y{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">
                clienteDireccion
              </code>{" "}
              sin alterar cantidades, series/IMEI, historial de inventario ni
              auditoría. Bloqueado mientras existan garantías vigentes, RMA
              abiertos o pedidos en curso.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs font-medium text-slate-500">
            Elegibles directos (&ge; 7 años)
          </p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700">
            {stats.elegiblesDirectos}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs font-medium text-slate-500">
            En retención SRI (&lt; 7 años)
          </p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-amber-700">
            {stats.enRetencion}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs font-medium text-slate-500">
            Bloqueados (garantía/RMA/curso)
          </p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-700">
            {stats.bloqueados}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <p className="text-xs font-medium text-slate-500">
            Pedidos anonimizados
          </p>
          <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {stats.anonimizados}
          </p>
        </div>
      </div>

      {feedback ? (
        <div
          className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline"
          >
            Cerrar
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por código de pedido, cliente o bodega..."
          className="sm:max-w-sm"
        />
        <Select value={filterEstado} onValueChange={(v) => setFilterEstado(v ?? "TODOS")}>
          <SelectTrigger className="sm:w-64">
            <SelectValue placeholder="Filtrar elegibilidad" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TODOS">Todos ({pedidos.length})</SelectItem>
            <SelectItem value="ELEGIBLES">
              Elegibles directos ({stats.elegiblesDirectos})
            </SelectItem>
            <SelectItem value="PENDIENTES">
              Sin bloqueo operativo ({stats.elegiblesDirectos + stats.enRetencion})
            </SelectItem>
            <SelectItem value="BLOQUEADOS">
              Bloqueados ({stats.bloqueados})
            </SelectItem>
            <SelectItem value="ANONIMIZADOS">
              Ya anonimizados ({stats.anonimizados})
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Pedido</TableHead>
              <TableHead>Titular / Documento</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Retención SRI (7 años)</TableHead>
              <TableHead>Garantías / RMA</TableHead>
              <TableHead className="text-right">Acción LOPDP</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-8 text-center text-sm text-slate-500"
                >
                  No hay pedidos que coincidan con el filtro seleccionado.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="font-mono text-sm font-medium text-slate-900">
                      {item.codigo}
                    </div>
                    <div className="font-mono text-xs text-slate-500">
                      {item.bodegaCodigo} · {item.fechaBaseIso.slice(0, 10)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-medium text-slate-900">
                      {item.clienteNombre}
                    </div>
                    <div className="font-mono text-xs text-slate-500">
                      Doc: {item.clienteDocumentoEnmascarado}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-xs">
                      {item.estado}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {item.plazoRetencionCumplido ? (
                      <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                        Plazo cumplido
                      </Badge>
                    ) : (
                      <div className="space-y-0.5">
                        <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">
                          Vigente
                        </Badge>
                        <div className="font-mono text-xs text-slate-500">
                          Hasta {item.fechaFinRetencionIso.slice(0, 10)}
                        </div>
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {item.garantiaVigenteHastaIso ? (
                      <span className="text-xs text-amber-800">
                        Garantía hasta {item.garantiaVigenteHastaIso.slice(0, 10)}
                      </span>
                    ) : item.casosRMAAbiertos > 0 ? (
                      <span className="text-xs text-red-700">
                        {item.casosRMAAbiertos} RMA abierto(s)
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Sin garantías activas ({item.unidadesCount} u.)
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {item.clienteAnonimizado ? (
                      <Badge
                        variant="secondary"
                        className="inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="size-3.5 text-emerald-700" />
                        Anonimizado
                      </Badge>
                    ) : item.bloqueadoOperativamente ? (
                      <span
                        title={item.razonBloqueo ?? "Bloqueado operativamente"}
                        className="inline-flex items-center gap-1 text-xs text-slate-500"
                      >
                        <Lock className="size-3.5" />
                        {item.razonBloqueo}
                      </span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          item.plazoRetencionCumplido ? "destructive" : "outline"
                        }
                        onClick={() => openDialog(item)}
                      >
                        Anonimizar PII
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog
        open={selectedPedido !== null}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="size-5" />
              Confirmar Anonimización Irreversible (LOPDP)
            </DialogTitle>
            <DialogDescription>
              Pedido{" "}
              <span className="font-mono font-semibold text-slate-900">
                {selectedPedido?.codigo}
              </span>
              . Esta acción eliminará definitivamente nombre, documento, teléfono
              y dirección del cliente sin romper la trazabilidad de series,
              kardex ni historial contable.
            </DialogDescription>
          </DialogHeader>

          {selectedPedido ? (
            <div className="space-y-4">
              {!selectedPedido.plazoRetencionCumplido ? (
                <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                  <p className="font-semibold">
                    Retención tributaria SRI vigente hasta{" "}
                    <span className="font-mono">
                      {selectedPedido.fechaFinRetencionIso.slice(0, 10)}
                    </span>
                  </p>
                  <label className="mt-2 flex cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      checked={excepcionLegal}
                      onChange={(e) => setExcepcionLegal(e.target.checked)}
                      className="mt-0.5 size-4 rounded border-amber-400"
                    />
                    <span>
                      Confirmo que existe base legal expresa LOPDP (solicitud
                      verificada de supresión/eliminación o resolución
                      regulatoria) para anonimizar antes de los 7 años.
                    </span>
                  </label>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="lopdp-motivo">
                  Motivo legal / operativo (mínimo 10 caracteres)
                </Label>
                <Input
                  id="lopdp-motivo"
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Ej. Solicitud LOPDP #2026-041 de supresión de datos tras vencimiento..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lopdp-confirm">
                  Escribe{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-red-700">
                    ANONIMIZAR
                  </code>{" "}
                  para confirmar
                </Label>
                <Input
                  id="lopdp-confirm"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="ANONIMIZAR"
                  className="font-mono"
                />
              </div>

              {dialogError ? (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {dialogError}
                </p>
              ) : null}
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={closeDialog}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmAnonymize}
              disabled={isPending}
            >
              {isPending ? "Anonimizando..." : "Ejecutar Anonimización"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
