"use client";

import { Rol } from "@prisma/client";
import { Pencil, Plus, Power, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  createUsuarioAction,
  toggleUsuarioActivoAction,
  updateUsuarioAction,
} from "@/actions/admin.actions";
import { RolBadge } from "@/components/badges";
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

export interface AdminUserRow {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  activo: boolean;
  bodegaId: string | null;
  bodegaCodigo: string | null;
  bodegaNombre: string | null;
  lastActivityAt: string;
}

export interface AdminBodegaOption {
  id: string;
  codigo: string;
  nombre: string;
  activa: boolean;
}

interface UsersPanelProps {
  users: AdminUserRow[];
  bodegas: AdminBodegaOption[];
  currentUserId: string;
}

const ROLES: readonly Rol[] = [
  Rol.GERENTE,
  Rol.ADMIN,
  Rol.COMPRAS,
  Rol.OPERADOR,
  Rol.POSTVENTA,
];

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("es-EC", {
    dateStyle: "short",
    timeStyle: "short",
    hour12: false,
  }).format(new Date(iso));
}

export function UsersPanel({ users, bodegas, currentUserId }: UsersPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Estado modal crear
  const [createOpen, setCreateOpen] = useState(false);
  const [newNombre, setNewNombre] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRol, setNewRol] = useState<Rol>(Rol.OPERADOR);
  const [newBodegaId, setNewBodegaId] = useState<string>(
    bodegas[0]?.id ?? "NONE"
  );
  const [createError, setCreateError] = useState<string | null>(null);

  // Estado modal editar
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [editNombre, setEditNombre] = useState("");
  const [editRol, setEditRol] = useState<Rol>(Rol.OPERADOR);
  const [editBodegaId, setEditBodegaId] = useState<string>("NONE");
  const [editActivo, setEditActivo] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);

  const openCreateModal = () => {
    setNewNombre("");
    setNewEmail("");
    setNewPassword("");
    setNewRol(Rol.OPERADOR);
    setNewBodegaId(bodegas[0]?.id ?? "NONE");
    setCreateError(null);
    setCreateOpen(true);
  };

  const openEditModal = (user: AdminUserRow) => {
    setEditingUser(user);
    setEditNombre(user.nombre);
    setEditRol(user.rol);
    setEditBodegaId(user.bodegaId ?? "NONE");
    setEditActivo(user.activo);
    setEditError(null);
  };

  const handleCreateSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreateError(null);

    startTransition(async () => {
      const result = await createUsuarioAction({
        nombre: newNombre,
        email: newEmail,
        password: newPassword,
        rol: newRol,
        bodegaId: newBodegaId === "NONE" ? null : newBodegaId,
        activo: true,
      });

      if (!result.ok) {
        setCreateError(result.error);
        return;
      }

      setCreateOpen(false);
      setFeedback({
        type: "success",
        text: result.message ?? "Usuario creado.",
      });
      router.refresh();
    });
  };

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingUser) return;
    setEditError(null);

    startTransition(async () => {
      const result = await updateUsuarioAction({
        id: editingUser.id,
        nombre: editNombre,
        rol: editRol,
        bodegaId: editBodegaId === "NONE" ? null : editBodegaId,
        activo: editActivo,
      });

      if (!result.ok) {
        setEditError(result.error);
        return;
      }

      setEditingUser(null);
      setFeedback({
        type: "success",
        text: result.message ?? "Usuario actualizado.",
      });
      router.refresh();
    });
  };

  const handleToggleActivo = (user: AdminUserRow) => {
    setFeedback(null);
    startTransition(async () => {
      const result = await toggleUsuarioActivoAction({
        id: user.id,
        activo: !user.activo,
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
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Usuarios y Control de Acceso
          </h2>
          <p className="text-sm text-slate-600">
            Administra roles, asignación obligatoria de bodega para operadores y estado de cuentas.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreateModal}
          className="gap-2 bg-slate-900 text-white hover:bg-slate-800"
        >
          <UserPlus className="size-4" />
          Nuevo usuario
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
              <TableHead>Usuario</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Bodega asignada</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Última actividad</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              return (
                <TableRow key={user.id}>
                  <TableCell>
                    <p className="font-medium text-slate-900">
                      {user.nombre}{" "}
                      {isSelf ? (
                        <span className="ml-1 text-xs font-normal text-slate-500">
                          (Tú)
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </TableCell>
                  <TableCell>
                    <RolBadge rol={user.rol} />
                  </TableCell>
                  <TableCell>
                    {user.bodegaCodigo ? (
                      <div>
                        <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {user.bodegaCodigo}
                        </span>
                        <p className="text-xs text-slate-500">
                          {user.bodegaNombre}
                        </p>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Multi-bodega
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {user.activo ? (
                      <Badge className="border border-emerald-300 bg-emerald-100 text-emerald-800">
                        Activo
                      </Badge>
                    ) : (
                      <Badge className="border border-rose-300 bg-rose-100 text-rose-800">
                        Inactivo
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-600 tabular-nums">
                    {formatDateTime(user.lastActivityAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending}
                        onClick={() => openEditModal(user)}
                        className="gap-1.5"
                      >
                        <Pencil className="size-3.5" />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isPending || (isSelf && user.activo)}
                        title={
                          isSelf && user.activo
                            ? "No puedes desactivar tu propia cuenta"
                            : undefined
                        }
                        onClick={() => handleToggleActivo(user)}
                        className={
                          user.activo
                            ? "gap-1.5 border-rose-200 text-rose-700 hover:bg-rose-50"
                            : "gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                        }
                      >
                        <Power className="size-3.5" />
                        {user.activo ? "Desactivar" : "Activar"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Dialog Crear Usuario */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="size-4" />
              Crear nuevo usuario
            </DialogTitle>
            <DialogDescription>
              La contraseña se almacenará cifrada con bcrypt (costo 12). Si el rol es OPERADOR debes asignar una bodega.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            {createError ? (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {createError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="new-nombre">Nombre completo</Label>
              <Input
                id="new-nombre"
                required
                value={newNombre}
                onChange={(e) => setNewNombre(e.target.value)}
                placeholder="Ej. Juan Pérez"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-email">Correo corporativo</Label>
              <Input
                id="new-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="juan.perez@yavix.local"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-password">Contraseña inicial</Label>
              <Input
                id="new-password"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 8 caracteres"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Rol</Label>
                <Select
                  value={newRol}
                  onValueChange={(val) => setNewRol((val as Rol) ?? Rol.OPERADOR)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>
                  Bodega {newRol === Rol.OPERADOR ? "(obligatoria)" : "(opcional)"}
                </Label>
                <Select
                  value={newBodegaId}
                  onValueChange={(val) => setNewBodegaId(val ?? "NONE")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Sin bodega específica</SelectItem>
                    {bodegas.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        <span className="font-mono">{b.codigo}</span> — {b.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-slate-900 text-white hover:bg-slate-800"
              >
                {isPending ? "Guardando..." : "Crear usuario"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Editar Usuario */}
      <Dialog
        open={editingUser !== null}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar usuario</DialogTitle>
            <DialogDescription>
              {editingUser?.email} — Los cambios de rol o desactivación se reflejan inmediatamente en el servidor.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-4">
            {editError ? (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {editError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="edit-nombre">Nombre completo</Label>
              <Input
                id="edit-nombre"
                required
                value={editNombre}
                onChange={(e) => setEditNombre(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Rol</Label>
                <Select
                  value={editRol}
                  onValueChange={(val) =>
                    setEditRol((val as Rol) ?? Rol.OPERADOR)
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>
                  Bodega {editRol === Rol.OPERADOR ? "(obligatoria)" : "(opcional)"}
                </Label>
                <Select
                  value={editBodegaId}
                  onValueChange={(val) => setEditBodegaId(val ?? "NONE")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Sin bodega específica</SelectItem>
                    {bodegas.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        <span className="font-mono">{b.codigo}</span> — {b.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Estado de la cuenta</Label>
              <Select
                value={editActivo ? "ACTIVE" : "INACTIVE"}
                onValueChange={(val) => setEditActivo(val === "ACTIVE")}
                disabled={editingUser?.id === currentUserId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Activo</SelectItem>
                  <SelectItem value="INACTIVE">Inactivo</SelectItem>
                </SelectContent>
              </Select>
              {editingUser?.id === currentUserId ? (
                <p className="text-xs text-slate-500">
                  No puedes desactivar tu propia cuenta de administrador.
                </p>
              ) : null}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingUser(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-slate-900 text-white hover:bg-slate-800"
              >
                {isPending ? "Guardando..." : "Guardar cambios"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
