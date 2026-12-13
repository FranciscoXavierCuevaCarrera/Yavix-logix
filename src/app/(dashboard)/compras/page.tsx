"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { puedeVerCostos, puedeVerModulo } from "@/lib/permissions";
import { useRol } from "@/lib/rol-context";

import { obtenerCompras } from "@/lib/services/compras.service";
import { obtenerProveedores } from "@/lib/services/proveedores.service";

import { bodegasMock } from "@/types/bodega";
import type { Compra } from "@/types/compra";
import type { Proveedor } from "@/types/proveedor";

import {
  DataTable,
  type Columna,
} from "@/components/shared/data_table";

import { EstadoChip } from "@/components/shared/estado_chip";

export default function ComprasPage() {
  const rol = useRol();
  const mostrarCostos = puedeVerCostos(rol);

  const [compras, setCompras] = useState<Compra[]>([]);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let cancelado = false;

    async function cargarCompras() {
      try {
        setCargando(true);
        setError(null);

        const [datosCompras, datosProveedores] = await Promise.all([
          obtenerCompras(),
          obtenerProveedores(),
        ]);

        if (!cancelado) {
          setCompras(datosCompras);
          setProveedores(datosProveedores);
        }
      } catch {
        if (!cancelado) {
          setError("No se pudieron cargar las órdenes de compra.");
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    cargarCompras();

    return () => {
      cancelado = true;
    };
  }, [intento]);

  const columnas: Columna<Compra>[] = [
    {
      clave: "codigo",
      titulo: "Código de compra",
      esCodigo: true,
      render: (compra) => compra.codigo,
    },
    {
      clave: "proveedor",
      titulo: "Proveedor",
      render: (compra) =>
        proveedores.find(
          (proveedor) => proveedor.id === compra.proveedorId
        )?.razonSocial ?? "Proveedor no encontrado",
    },
    {
      clave: "bodega",
      titulo: "Bodega destino",
      render: (compra) =>
        bodegasMock.find(
          (bodega) => bodega.id === compra.bodegaId
        )?.nombre ?? "Bodega no encontrada",
    },
    {
      clave: "fecha",
      titulo: "Fecha",
      render: (compra) =>
        new Date(compra.fecha + "T00:00:00").toLocaleDateString("es-EC"),
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (compra) => <EstadoChip estado={compra.estado} />,
    },
    {
      clave: "acciones",
      titulo: "Acciones",
      render: (compra) => (
        <Link
          href={`/compras/${compra.id}`}
          className="font-medium text-blue-600 hover:text-blue-800 hover:underline"
        >
          Ver detalle
        </Link>
      ),
    },
  ];

  if (mostrarCostos) {
    columnas.push({
      clave: "total",
      titulo: "Total",
      alinearDerecha: true,
      render: (compra) =>
        compra.total.toLocaleString("es-EC", {
          style: "currency",
          currency: "USD",
        }),
    });
  }

  // Acceso solo ADMIN y COMPRAS (puedeVerModulo). El middleware también redirige.
  // BACKEND: al conectar el servicio real, el servidor debe validar el rol.
  if (!puedeVerModulo(rol, "compras")) {
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-lg font-semibold text-slate-900">
          Acceso restringido
        </h1>
        <p className="text-sm text-slate-600">
          No tienes permisos para ver el módulo de compras.
        </p>
        <Link
          href="/catalogo"
          className="inline-block min-h-11 py-2.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          Volver al catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">Módulos / Compras</p>
        <h1 className="text-2xl font-semibold text-slate-900">
          Órdenes de compra
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Consulta las órdenes de compra, sus proveedores y bodegas de destino.
        </p>
        <div className="mt-4">
          <Link
            href="/compras/nueva"
            className="inline-flex min-h-11 items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Nueva compra
          </Link>
        </div>
      </div>

      {cargando ? (
        <div className="rounded-lg border bg-white p-8 text-center text-slate-600">
          Cargando órdenes de compra...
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
      ) : compras.length === 0 ? (
        <div className="rounded-lg border bg-white p-8 text-center">
          <p className="font-medium text-slate-700">
            No hay órdenes de compra registradas.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Las órdenes aparecerán aquí cuando estén disponibles.
          </p>
        </div>
      ) : (
        <DataTable
          columnas={columnas}
          datos={compras}
          textoBusqueda={(compra) => {
            const proveedor = proveedores.find(
              (item) => item.id === compra.proveedorId
            );

            const bodega = bodegasMock.find(
              (item) => item.id === compra.bodegaId
            );

            return [
              compra.codigo,
              proveedor?.razonSocial,
              bodega?.nombre,
              compra.estado,
              compra.fecha,
            ]
              .filter(Boolean)
              .join(" ");
          }}
          placeholderBusqueda="Buscar por código, proveedor o bodega..."
        />
      )}
    </div>
  );
}