"use client";

import { MapPin, Pencil, Plus, Power, Warehouse } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  createBodegaAction,
  createUbicacionAction,
  toggleBodegaActivaAction,
  updateBodegaAction,
} from "@/actions/admin.actions";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface AdminBodegaRow {
  id: string;
  codigo: string;
  nombre: string;
  direccion: string;
  activa: boolean;
  ubicaciones: Array<{ id: string; codigo: string }>;
}

interface WarehousesPanelProps {
  bodegas: AdminBodegaRow[];
}

export function WarehousesPanel({ bodegas }: WarehousesPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modal bodega (crear/editar)
  const [bodegaDialogOpen, setBodegaDialogOpen] = useState(false);
  const [editingBodega, setEditingBodega] = useState<AdminBodegaRow | null>(
    null
  );
  const [codigo, setCodigo] = useState("");
  const [nombre, setNombre] = useState("");
  const [direccion, setDireccion] = useState("");
  const [bodegaError, setBodegaError] = useState<string | null>(null);

  // Modal ubicación
  const [ubicacionTarget, setUbicacionTarget] = useState<AdminBodegaRow | null>(
    null
  );
  const [ubicacionCodigo, setUbicacionCodigo] = useState("");
  const [ubicacionError, setUbicacionError] = useState<string | null>(null);

  const openCreateBodega = () => {
    setEditingBodega(null);
    setCodigo("");
    setNombre("");
    setDireccion("");
    setBodegaError(null);
    setBodegaDialogOpen(true);
  };

  const openEditBodega = (bodega: AdminBodegaRow) => {
    setEditingBodega(bodega);
    setCodigo(bodega.codigo);
    setNombre(bodega.nombre);
    setDireccion(bodega.direccion);
    setBodegaError(null);
    setBodegaDialogOpen(true);
  };

  const handleBodegaSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBodegaError(null);

    startTransition(async () => {
      const result = editingBodega
        ? await updateBodegaAction({
            id: editingBodega.id,
            codigo,
            nombre,
            direccion,
            activa: editingBodega.activa,
          })
        : await createBodegaAction({
            codigo,
            nombre,
            direccion,
            activa: true,
          });

      if (!result.ok) {
        setBodegaError(result.error);
        return;
      }

      setBodegaDialogOpen(false);
      setFeedback({
        type: "success",
        text: result.message ?? "Bodega guardada.",
      });
      router.refresh();
    });
  };

  const handleToggleBodega = (bodega: AdminBodegaRow) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleBodegaActivaAction({
        id: bodega.id,
        activa: !bodega.activa,
      });

      if (!result.ok) {
        setFeedback({ type: "error", text: result.error });
        return;
      }

      setFeedback({
        type: "success",
        text: result.message ?? "Estado de bodega actualizado.",
      });
      router.refresh();
    });
  };

  const openCreateUbicacion = (bodega: AdminBodegaRow) => {
    setUbicacionTarget(bodega);
    setUbicacionCodigo("");
    setUbicacionError(null);
  };

  const handleUbicacionSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ubicacionTarget) return;
    setUbicacionError(null);

    startTransition(async () => {
      const result = await createUbicacionAction({
        bodegaId: ubicacionTarget.id,
        codigo: ubicacionCodigo,
      });

      if (!result.ok) {
        setUbicacionError(result.error);
        return;
      }

      setUbicacionTarget(null);
      setFeedback({
        type: "success",
        text: result.message ?? "Ubicación creada.",
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Bodegas y Ubicaciones Físicas
          </h2>
          <p className="text-sm text-slate-600">
            Configura sedes de almacenamiento y ubicaciones por pasillo, estante y nivel.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreateBodega}
          className="gap-2 bg-slate-900 text-white hover:bg-slate-800"
        >
          <Warehouse className="size-4" />
          Nueva bodega
        </Button>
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
              <TableHead>Nombre y Dirección</TableHead>
              <TableHead>Ubicaciones</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bodegas.map((bodega) => (
              <TableRow key={bodega.id}>
                <TableCell className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                  {bodega.codigo}
                </TableCell>
                <TableCell>
                  <p className="font-medium text-slate-900">{bodega.nombre}</p>
                  <p className="text-xs text-slate-500">{bodega.direccion}</p>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {bodega.ubicaciones.length === 0 ? (
                      <span className="text-xs text-slate-400">
                        Sin ubicaciones
                      </span>
                    ) : (
                      bodega.ubicaciones.map((u) => (
                        <span
                          key={u.id}
                          className="inline-flex items-center rounded border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-800 tabular-nums"
                        >
                          {u.codigo}
                        </span>
                      ))
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => openCreateUbicacion(bodega)}
                      className="gap-1 text-slate-700"
                    >
                      <Plus className="size-3" />
                      Ubicación
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  {bodega.activa ? (
                    <Badge className="border border-emerald-300 bg-emerald-100 text-emerald-800">
                      Activa
                    </Badge>
                  ) : (
                    <Badge className="border border-rose-300 bg-rose-100 text-rose-800">
                      Inactiva
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isPending}
                      onClick={() => openEditBodega(bodega)}
                      className="gap-1.5"
                    >
                      <Pencil className="size-3.5" />
                      Editar
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleToggleBodega(bodega)}
                      className={
                        bodega.activa
                          ? "gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50"
                          : "gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                      }
                    >
                      <Power className="size-3.5" />
                      {bodega.activa ? "Desactivar" : "Activar"}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Dialog Crear / Editar Bodega */}
      <Dialog open={bodegaDialogOpen} onOpenChange={setBodegaDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingBodega ? "Editar bodega" : "Nueva bodega"}
            </DialogTitle>
            <DialogDescription>
              Usa el formato estándar{" "}
              <span className="font-mono">BOD-CIUDAD-NN</span> (ej.{" "}
              <span className="font-mono">BOD-CUE-01</span>).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleBodegaSubmit} className="space-y-4">
            {bodegaError ? (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {bodegaError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="bodega-codigo">Código</Label>
              <Input
                id="bodega-codigo"
                required
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                placeholder="BOD-CUE-01"
                className="font-mono uppercase tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bodega-nombre">Nombre</Label>
              <Input
                id="bodega-nombre"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Bodega Sucursal Cuenca"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bodega-direccion">Dirección</Label>
              <Input
                id="bodega-direccion"
                required
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Av. Remigio Crespo 4-20, Cuenca"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setBodegaDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-slate-900 text-white hover:bg-slate-800"
              >
                {isPending ? "Guardando..." : "Guardar bodega"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Nueva Ubicación */}
      <Dialog
        open={ubicacionTarget !== null}
        onOpenChange={(open) => {
          if (!open) setUbicacionTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="size-4" />
              Nueva ubicación física
            </DialogTitle>
            <DialogDescription>
              Bodega{" "}
              <span className="font-mono font-semibold">
                {ubicacionTarget?.codigo}
              </span>{" "}
              — Formato PASILLO-ESTANTE-NIVEL (ej.{" "}
              <span className="font-mono">A-01-N3</span>).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUbicacionSubmit} className="space-y-4">
            {ubicacionError ? (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {ubicacionError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="ubicacion-codigo">Código de ubicación</Label>
              <Input
                id="ubicacion-codigo"
                required
                value={ubicacionCodigo}
                onChange={(e) =>
                  setUbicacionCodigo(e.target.value.toUpperCase())
                }
                placeholder="A-01-N3"
                className="font-mono uppercase tabular-nums"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUbicacionTarget(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-slate-900 text-white hover:bg-slate-800"
              >
                {isPending ? "Guardando..." : "Agregar ubicación"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
