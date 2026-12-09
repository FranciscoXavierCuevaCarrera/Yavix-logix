"use client";

import { Building2, Pencil, Plus, Power } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  createProveedorAction,
  toggleProveedorActivoAction,
  updateProveedorAction,
} from "@/actions/compras.actions";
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

export interface ComprasProveedorRow {
  id: string;
  ruc: string;
  razonSocial: string;
  contacto: string | null;
  email: string | null;
  telefono: string | null;
  activo: boolean;
}

interface SuppliersPanelProps {
  proveedores: ComprasProveedorRow[];
  canEdit: boolean;
}

export function SuppliersPanel({ proveedores, canEdit }: SuppliersPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ComprasProveedorRow | null>(null);
  const [ruc, setRuc] = useState("");
  const [razonSocial, setRazonSocial] = useState("");
  const [contacto, setContacto] = useState("");
  const [email, setEmail] = useState("");
  const [telefono, setTelefono] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = proveedores.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.ruc.toLowerCase().includes(q) ||
      p.razonSocial.toLowerCase().includes(q) ||
      (p.contacto ?? "").toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    setEditing(null);
    setRuc("");
    setRazonSocial("");
    setContacto("");
    setEmail("");
    setTelefono("");
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (prov: ComprasProveedorRow) => {
    setEditing(prov);
    setRuc(prov.ruc);
    setRazonSocial(prov.razonSocial);
    setContacto(prov.contacto ?? "");
    setEmail(prov.email ?? "");
    setTelefono(prov.telefono ?? "");
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canEdit) return;
    setFormError(null);

    startTransition(async () => {
      const result = editing
        ? await updateProveedorAction({
            id: editing.id,
            ruc,
            razonSocial,
            contacto,
            email,
            telefono,
            activo: editing.activo,
          })
        : await createProveedorAction({
            ruc,
            razonSocial,
            contacto,
            email,
            telefono,
            activo: true,
          });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setDialogOpen(false);
      setFeedback({
        type: "success",
        text: result.message ?? "Proveedor guardado.",
      });
      router.refresh();
    });
  };

  const handleToggle = (prov: ComprasProveedorRow) => {
    if (!canEdit) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleProveedorActivoAction({
        id: prov.id,
        activo: !prov.activo,
      });

      if (!result.ok) {
        setFeedback({ type: "error", text: result.error });
        return;
      }

      setFeedback({
        type: "success",
        text: result.message ?? "Estado actualizado.",
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por RUC, razón social o contacto..."
            className="bg-white"
          />
        </div>

        {canEdit ? (
          <Button
            type="button"
            onClick={openCreate}
            className="gap-2 bg-slate-900 text-white hover:bg-slate-800"
          >
            <Plus className="size-4" />
            Nuevo proveedor
          </Button>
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
              <TableHead>RUC</TableHead>
              <TableHead>Razón Social</TableHead>
              <TableHead>Contacto</TableHead>
              <TableHead>Correo / Teléfono</TableHead>
              <TableHead>Estado</TableHead>
              {canEdit ? (
                <TableHead className="text-right">Acciones</TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canEdit ? 6 : 5}
                  className="py-10 text-center text-sm text-slate-500"
                >
                  No se encontraron proveedores.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((prov) => (
                <TableRow key={prov.id}>
                  <TableCell className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {prov.ruc}
                  </TableCell>
                  <TableCell className="font-medium text-slate-900">
                    {prov.razonSocial}
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">
                    {prov.contacto ?? "—"}
                  </TableCell>
                  <TableCell>
                    <p className="text-xs text-slate-700">
                      {prov.email ?? "—"}
                    </p>
                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                      {prov.telefono ?? "—"}
                    </p>
                  </TableCell>
                  <TableCell>
                    {prov.activo ? (
                      <Badge className="border border-emerald-300 bg-emerald-100 text-emerald-800">
                        Activo
                      </Badge>
                    ) : (
                      <Badge className="border border-rose-300 bg-rose-100 text-rose-800">
                        Inactivo
                      </Badge>
                    )}
                  </TableCell>
                  {canEdit ? (
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => openEdit(prov)}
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
                          onClick={() => handleToggle(prov)}
                          className={
                            prov.activo
                              ? "gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50"
                              : "gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          }
                        >
                          <Power className="size-3.5" />
                          {prov.activo ? "Desactivar" : "Activar"}
                        </Button>
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {canEdit ? (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Building2 className="size-4" />
                {editing ? "Editar proveedor" : "Nuevo proveedor"}
              </DialogTitle>
              <DialogDescription>
                Registra los datos fiscales y de contacto del proveedor.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError ? (
                <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {formError}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="prov-ruc">RUC (10 a 13 dígitos)</Label>
                <Input
                  id="prov-ruc"
                  required
                  value={ruc}
                  onChange={(e) => setRuc(e.target.value)}
                  placeholder="1790012345001"
                  className="font-mono tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prov-razon">Razón social</Label>
                <Input
                  id="prov-razon"
                  required
                  value={razonSocial}
                  onChange={(e) => setRazonSocial(e.target.value)}
                  placeholder="Importadora TechAndes S.A."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prov-contacto">Persona de contacto</Label>
                <Input
                  id="prov-contacto"
                  value={contacto}
                  onChange={(e) => setContacto(e.target.value)}
                  placeholder="Roberto Andrade"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prov-email">Correo</Label>
                  <Input
                    id="prov-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ventas@proveedor.ec"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prov-telefono">Teléfono</Label>
                  <Input
                    id="prov-telefono"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="+593 2 245 8900"
                    className="font-mono tabular-nums"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-slate-900 text-white hover:bg-slate-800"
                >
                  {isPending ? "Guardando..." : "Guardar proveedor"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
