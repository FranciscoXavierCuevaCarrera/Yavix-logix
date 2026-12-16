"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DataTable, type Columna } from "@/components/shared/data_table";
import { EstadoChip } from "@/components/shared/estado_chip";
import { EstadoVacio } from "@/components/shared/estado_vacio";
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

  const columnas: Columna<UsuarioAdmin>[] = [
    { clave: "nombre", titulo: "Nombre", render: (u) => u.nombre },
    { clave: "correo", titulo: "Correo", render: (u) => u.correo },
    { clave: "rol", titulo: "Rol", render: (u) => u.rol },
    {
      clave: "estado",
      titulo: "Estado",
      render: (u) => <EstadoChip estado={u.activo ? "ACTIVO" : "INACTIVO"} />,
    },
    {
      clave: "acciones",
      titulo: "Acciones",
      render: (u) => (
        <Button
          variant="outline"
          onClick={() => abrirEditar(u)}
          className="h-11 px-3"
        >
          Editar
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Datos de prueba (MOCK): los cambios no se guardan y se pierden al
          recargar. Nunca se muestra la contraseña.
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
              className="h-11"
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
              className="h-11"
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

          <div className="flex min-h-11 items-center gap-2">
            <input
              id="activo"
              type="checkbox"
              className="size-4"
              {...register("activo")}
            />
            <Label htmlFor="activo" className="min-h-11">Usuario activo</Label>
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="h-11 px-4">
              Guardar (demo)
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
        <EstadoVacio
          titulo="No hay usuarios todavía"
          descripcion='Crea el primero con el botón "Nuevo usuario".'
        />
      ) : (
        <DataTable
          columnas={columnas}
          datos={usuarios}
          textoBusqueda={(u) => `${u.nombre} ${u.correo} ${u.rol}`}
          placeholderBusqueda="Buscar por nombre, correo o rol..."
        />
      )}
    </div>
  );
}