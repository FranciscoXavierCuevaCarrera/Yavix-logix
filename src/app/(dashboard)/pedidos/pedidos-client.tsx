"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  obtenerPedidos,
  cancelarPedido,
  cambiarEstadoPedido,
} from "@/lib/services/pedidos.service";
import type { Pedido } from "@/types/pedido";
import { DataTable, type Columna } from "@/components/shared/data_table";
import { EstadoChip } from "@/components/shared/estado_chip";
import { EstadoCarga } from "@/components/shared/estado_carga";
import { EstadoError } from "@/components/shared/estado_error";
import { EstadoVacio } from "@/components/shared/estado_vacio";
import { Button } from "@/components/ui/button";

function formatoFecha(fecha: string) {
  return new Intl.DateTimeFormat("es-EC", {
    dateStyle: "medium",
  }).format(new Date(fecha));
}

export default function PedidosClient() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [errorAccion, setErrorAccion] = useState("");
  const [intento, setIntento] = useState(0);

  const cargarPedidos = useCallback(async (mostrarCarga = true) => {
    try {
      if (mostrarCarga) setCargando(true);
      setError("");
      const resultado = await obtenerPedidos();
      setPedidos(resultado);
    } catch {
      setError("No se pudieron cargar los pedidos.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarPedidos();
  }, [cargarPedidos, intento]);

  async function manejarCancelacion(id: string) {
    const confirmar = window.confirm(
      "¿Estás seguro de que deseas cancelar este pedido?"
    );

    if (!confirmar) return;

    try {
      setErrorAccion("");
      await cancelarPedido(id);
      await cargarPedidos(false);
    } catch (error) {
      setErrorAccion(
        error instanceof Error
          ? error.message
          : "No se pudo cancelar el pedido."
      );
    }
  }

  async function manejarPreparacion(id: string) {
    try {
      setErrorAccion("");
      await cambiarEstadoPedido(id, "EN_PREPARACION");
      await cargarPedidos(false);
    } catch (error) {
      setErrorAccion(
        error instanceof Error
          ? error.message
          : "No se pudo preparar el pedido."
      );
    }
  }

  const columnas: Columna<Pedido>[] = [
    {
      clave: "codigo",
      titulo: "Código",
      esCodigo: true,
      render: (pedido) => pedido.codigo,
    },
    {
      clave: "producto",
      titulo: "Producto",
      render: (pedido) => (
        <div>
          <p>{pedido.productoNombre}</p>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            {pedido.productoSku}
          </p>
        </div>
      ),
    },
    {
      clave: "cantidad",
      titulo: "Cantidad",
      alinearDerecha: true,
      render: (pedido) => (
        <span className="tabular-nums">{pedido.cantidad}</span>
      ),
    },
    {
      clave: "fecha",
      titulo: "Fecha",
      render: (pedido) => formatoFecha(pedido.fechaCreacion),
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (pedido) => <EstadoChip estado={pedido.estado} />,
    },
    {
      clave: "acciones",
      titulo: "Acciones",
      render: (pedido) => (
        <div className="flex flex-wrap gap-2">
          {pedido.estado === "PENDIENTE_DESPACHO" && (
            <Button
              className="min-h-11"
              onClick={() => manejarPreparacion(pedido.id)}
            >
              Preparar
            </Button>
          )}

          {pedido.estado === "EN_PREPARACION" && (
            <Link
              href="/despachos"
              className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
            >
              Ir a despachos
            </Link>
          )}

          {(pedido.estado === "PENDIENTE_DESPACHO" ||
            pedido.estado === "EN_PREPARACION") && (
            <Button
              variant="destructive"
              className="min-h-11"
              onClick={() => manejarCancelacion(pedido.id)}
            >
              Cancelar
            </Button>
          )}

          {(pedido.estado === "DESPACHADO" ||
            pedido.estado === "CANCELADO") && (
            <span className="text-muted-foreground">—</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Pedidos</h1>
          <p className="text-muted-foreground">
            Consulta y administra los pedidos de venta.
          </p>
        </div>

        <Link
          href="/pedidos/nuevo"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
        >
          Crear pedido
        </Link>
      </div>

      {errorAccion && (
        <p
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm text-destructive"
        >
          {errorAccion}
        </p>
      )}

      {cargando ? (
        <EstadoCarga mensaje="Cargando pedidos..." />
      ) : error ? (
        <EstadoError
          mensaje={error}
          onReintentar={() => setIntento((actual) => actual + 1)}
        />
      ) : pedidos.length === 0 ? (
        <EstadoVacio
          titulo="No hay pedidos registrados"
          descripcion="Cuando crees un pedido, aparecerá en este listado."
        />
      ) : (
        <DataTable
          columnas={columnas}
          datos={pedidos}
          textoBusqueda={(pedido) =>
            `${pedido.codigo} ${pedido.productoNombre} ${pedido.productoSku} ${pedido.estado}`
          }
          placeholderBusqueda="Buscar por código, producto o estado..."
        />
      )}
    </div>
  );
}