"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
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
import { ROLES } from "@/lib/permissions";
import type { UsuarioAdmin } from "@/lib/services/usuarios.service";
import { esquemaUsuario, type DatosUsuario } from "./usuario-schema";

type Props = {
  usuariosIniciales: UsuarioAdmin[];
};

const VALORES_NUEVO: DatosUsuario = {
  nombre: "",
  correo: "",
  rol: "OPERADOR",
  activo: true,
};

export function AdminUsuarios({ usuariosIniciales }: Props) {
  // MOCK: los cambios viven solo en memoria; al recargar vuelven los datos de prueba.
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>(usuariosIniciales);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<DatosUsuario>({
    resolver: zodResolver(esquemaUsuario),
    defaultValues: VALORES_NUEVO,
  });

  function abrirNuevo() {
    reset(VALORES_NUEVO);
    setEditandoId(null);
    setMostrarFormulario(true);
  }

  function abrirEditar(usuario: UsuarioAdmin) {
    reset({
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      activo: usuario.activo,
    });
    setEditandoId(usuario.id);
    setMostrarFormulario(true);
  }

  function cancelar() {
    setMostrarFormulario(false);
    setEditandoId(null);
  }

  function alGuardar(datos: DatosUsuario) {
    const correo = datos.correo.toLowerCase();
    const repetido = usuarios.some(
      (u) => u.correo.toLowerCase() === correo && u.id !== editandoId,
    );

    if (repetido) {
      setError("correo", { message: "Ya existe un usuario con ese correo" });
      return;
    }

    if (editandoId !== null) {
      setUsuarios((actuales) =>
        actuales.map((u) => (u.id === editandoId ? { ...u, ...datos } : u)),
      );
    } else {
      setUsuarios((actuales) => [
        ...actuales,
        { id: `usr-${Date.now()}`, ...datos },
      ]);
    }

    cancelar();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          Datos de prueba (MOCK). Nunca se muestra la contraseña.
        </p>
        <Button onClick={abrirNuevo} className="h-11 px-4">
          Nuevo usuario
        </Button>
      </div>

      {mostrarFormulario && (
        <form
          onSubmit={handleSubmit(alGuardar)}
          noValidate
          className="max-w-md space-y-4 rounded-xl bg-white p-5 ring-1 ring-slate-200"
        >
          <h2 className="text-lg font-medium">
            {editandoId !== null ? "Editar usuario" : "Nuevo usuario"}
          </h2>

          <div className="space-y-1.5">
            <Label htmlFor="nombre">Nombre</Label>
            <Input
              id="nombre"
              aria-invalid={!!errors.nombre}
              {...register("nombre")}
            />
            {errors.nombre && (
              <p role="alert" className="text-sm text-destructive">
                {errors.nombre.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="correo">Correo electrónico</Label>
            <Input
              id="correo"
              type="email"
              aria-invalid={!!errors.correo}
              {...register("correo")}
            />
            {errors.correo && (
              <p role="alert" className="text-sm text-destructive">
                {errors.correo.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rol">Rol</Label>
            <select
              id="rol"
              className="h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              {...register("rol")}
            >
              {ROLES.map((rol) => (
                <option key={rol} value={rol}>
                  {rol}
                </option>
              ))}
            </select>
            {errors.rol && (
              <p role="alert" className="text-sm text-destructive">
                {errors.rol.message}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              id="activo"
              type="checkbox"
              className="size-4"
              {...register("activo")}
            />
            <Label htmlFor="activo">Usuario activo</Label>
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="h-11 px-4">
              Guardar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={cancelar}
              className="h-11 px-4"
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {usuarios.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-600 ring-1 ring-slate-200">
          No hay usuarios todavía. Crea el primero con el botón &quot;Nuevo
          usuario&quot;.
        </p>
      ) : (
        <div className="rounded-xl bg-white ring-1 ring-slate-200">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Activo</TableHead>
                <TableHead>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usuarios.map((usuario) => (
                <TableRow key={usuario.id}>
                  <TableCell>{usuario.nombre}</TableCell>
                  <TableCell>{usuario.correo}</TableCell>
                  <TableCell>{usuario.rol}</TableCell>
                  <TableCell>{usuario.activo ? "Sí" : "No"}</TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      onClick={() => abrirEditar(usuario)}
                      className="h-11 px-3"
                    >
                      Editar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}