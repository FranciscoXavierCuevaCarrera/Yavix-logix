
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { obtenerProveedores } from "@/lib/services/proveedores.service";
import { puedeHacer, type Rol } from "@/lib/permissions";
import type { Proveedor } from "@/types/proveedor";

import {
  DataTable,
  type Columna,
} from "@/components/shared/data_table";

export default function ProveedoresPage() {
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  // TODO: Reemplazar el rol mock por el rol de la sesión real (Tarea 3, login).
  const rol: Rol = "COMPRAS";
  const puedeGestionarProveedores = puedeHacer(rol, "proveedores_gestionar");

  useEffect(() => {
    let cancelado = false;

    async function cargarProveedores() {
      try {
        setCargando(true);
        setError(null);

        const datos = await obtenerProveedores();

        if (!cancelado) {
          setProveedores(datos);
        }
      } catch {
        if (!cancelado) {
          setError("No se pudieron cargar los proveedores.");
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    cargarProveedores();

    return () => {
      cancelado = true;
    };
  }, [intento]);

  const columnas: Columna<Proveedor>[] = [
    {
      clave: "ruc",
      titulo: "RUC",
      esCodigo: true,
      render: (proveedor) => proveedor.ruc,
    },
    {
      clave: "razonSocial",
      titulo: "Razón social",
      render: (proveedor) => (
        <div className="space-y-1">
          <p>{proveedor.razonSocial}</p>
          {puedeGestionarProveedores ? (
            <Link
              href={`/catalogo/proveedores/${proveedor.id}/editar`}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
            >
              Editar proveedor
            </Link>
          ) : null}
        </div>
      ),
    },
    {
      clave: "contacto",
      titulo: "Contacto",
      render: (proveedor) => proveedor.contacto || "No registrado",
    },
    {
      clave: "email",
      titulo: "Correo electrónico",
      render: (proveedor) => proveedor.email || "No registrado",
    },
    {
      clave: "telefono",
      titulo: "Teléfono",
      render: (proveedor) => proveedor.telefono || "No registrado",
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (proveedor) => (
        <span
          className={
            proveedor.activo
              ? "rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700"
              : "rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600"
          }
        >
          {proveedor.activo ? "Activo" : "Inactivo"}
        </span>
      ),
    },
  ];

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Catálogo / Proveedores
          </p>
          <h1 className="text-2xl font-semibold text-slate-900">
            Proveedores
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Consulta y administra los proveedores registrados.
          </p>
        </div>

        {puedeGestionarProveedores ? (
          <Link
            href="/catalogo/proveedores/nuevo"
            className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Nuevo proveedor
          </Link>
        ) : null}
      </div>

      {cargando ? (
        <div className="rounded-lg border bg-white p-8 text-center text-slate-600">
          Cargando proveedores...
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
          <p className="font-medium text-red-700">{error}</p>
          <button
            onClick={() => setIntento((actual) => actual + 1)}
            className="mt-3 rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
          >
            Intentar nuevamente
          </button>
        </div>
      ) : proveedores.length === 0 ? (
        <div className="rounded-lg border bg-white p-8 text-center">
          <p className="font-medium text-slate-700">
            No hay proveedores registrados.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {puedeGestionarProveedores
              ? "Puedes comenzar registrando un nuevo proveedor."
              : "No hay información disponible para mostrar."}
          </p>
        </div>
      ) : (
        <DataTable
          columnas={columnas}
          datos={proveedores}
          textoBusqueda={(proveedor) =>
            [
              proveedor.ruc,
              proveedor.razonSocial,
              proveedor.contacto,
              proveedor.email,
              proveedor.telefono,
            ]
              .filter(Boolean)
              .join(" ")
          }
          placeholderBusqueda="Buscar por RUC, razón social o contacto..."
        />
      )}
    </main>
  );
}
