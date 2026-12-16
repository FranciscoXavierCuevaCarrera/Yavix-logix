"use client";

import type { EstadoPedido } from "@prisma/client";
import { ClipboardList, Eye, Plus, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelarPedidoVentaAction } from "@/actions/pedidos.actions";
import { EstadoPedidoBadge } from "@/components/badges";
import { DataTable, type Columna } from "@/components/shared/data_table";
import { EstadoVacio } from "@/components/shared/estado_vacio";
import { Button } from "@/components/ui/button";

export interface PedidoVentaRow {
  id: string;
  codigo: string;
  clienteNombre: string;
  clienteDocumento: string;
  bodegaCodigo: string;
  bodegaNombre: string;
  creadoPorNombre: string;
  estado: EstadoPedido;
  transportista: string | null;
  guiaEnvio: string | null;
  totalUnidades: number;
  montoTotal: string;
  createdAt: string;
  fechaDespacho: string | null;
  detalles: {
    id: string;
    sku: string;
    nombre: string;
    requiereSerie: boolean;
    cantidad: number;
  }[];
}

export default function PedidosClient({
  pedidos,
  canEdit,
}: {
  pedidos: PedidoVentaRow[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleCancelar = (pedido: PedidoVentaRow) => {
    if (!canEdit) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await cancelarPedidoVentaAction({ pedidoId: pedido.id });
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error });
        return;
      }
      setFeedback({
        type: "success",
        text: res.message ?? `Pedido ${pedido.codigo} cancelado.`,
      });
      router.refresh();
    });
  };

  const columnas: Columna<PedidoVentaRow>[] = [
    {
      clave: "codigo",
      titulo: "Código",
      esCodigo: true,
      render: (p) => p.codigo,
    },
    {
      clave: "cliente",
      titulo: "Cliente",
      render: (p) => (
        <div>
          <p className="font-medium text-slate-900">{p.clienteNombre}</p>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            Doc: {p.clienteDocumento}
          </p>
        </div>
      ),
    },
    {
      clave: "bodega",
      titulo: "Bodega",
      render: (p) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
            {p.bodegaCodigo}
          </p>
          <p className="text-xs text-slate-500">{p.bodegaNombre}</p>
        </div>
      ),
    },
    {
      clave: "productos",
      titulo: "Detalle SKUs",
      render: (p) => (
        <div className="space-y-0.5 text-xs">
          {p.detalles.map((d) => (
            <p key={d.id} className="font-mono text-slate-700 tabular-nums">
              {d.sku} × {d.cantidad}
            </p>
          ))}
        </div>
      ),
    },
    {
      clave: "monto",
      titulo: "Total",
      esCodigo: true,
      alinearDerecha: true,
      render: (p) => `$${p.montoTotal}`,
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (p) => <EstadoPedidoBadge estado={p.estado} />,
    },
    {
      clave: "fecha",
      titulo: "Creación",
      esCodigo: true,
      render: (p) => new Date(p.createdAt).toLocaleDateString("es-EC"),
    },
    ...(canEdit
      ? [
          {
            clave: "acciones",
            titulo: "Acciones",
            alinearDerecha: true,
            render: (p: PedidoVentaRow) => {
              const puedeCancelar =
                p.estado === "PENDIENTE_DESPACHO" ||
                p.estado === "EN_PREPARACION";

              return puedeCancelar ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleCancelar(p)}
                  className="gap-1 border-rose-200 text-rose-700 hover:bg-rose-50"
                >
                  <XCircle className="size-3.5" />
                  Cancelar
                </Button>
              ) : (
                <span className="text-xs text-slate-400">—</span>
              );
            },
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <ClipboardList className="size-4 text-slate-700" />
            Pedidos Manuales y Reservas
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Pedidos de Venta
          </h1>
          <p className="text-sm text-slate-600">
            Validación de saldo vendible, reserva de accesorios y seguimiento de despacho.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!canEdit ? (
            <span className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-800">
              <Eye className="size-4" />
              Modo solo lectura (GERENTE)
            </span>
          ) : (
            <Link
              href="/pedidos/nuevo"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Nuevo pedido
            </Link>
          )}
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              : "rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {pedidos.length === 0 ? (
        <EstadoVacio
          titulo="No hay pedidos registrados"
          descripcion="Los pedidos creados en PostgreSQL aparecerán en este listado."
        />
      ) : (
        <DataTable
          columnas={columnas}
          datos={pedidos}
          textoBusqueda={(p) =>
            [
              p.codigo,
              p.clienteNombre,
              p.clienteDocumento,
              p.bodegaCodigo,
              p.estado,
              ...p.detalles.map((d) => d.sku),
            ].join(" ")
          }
          placeholderBusqueda="Buscar por código PED, cliente, documento, SKU o estado..."
        />
      )}
    </div>
  );
}
