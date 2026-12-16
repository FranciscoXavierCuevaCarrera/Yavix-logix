"use client";

import type { EstadoOrdenCompra } from "@prisma/client";
import { CheckCircle2, Eye, PackageCheck, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  aprobarOrdenCompraAction,
  cancelarOrdenCompraAction,
} from "@/actions/compras.actions";
import { EstadoOrdenCompraBadge } from "@/components/badges";
import { Button } from "@/components/ui/button";

export interface CompraDetalleLinea {
  id: string;
  productoId: string;
  sku: string;
  nombre: string;
  marca: string;
  requiereSerie: boolean;
  cantidadOrdenada: number;
  cantidadRecibida: number;
  costoUnitario: string;
  subtotal: string;
}

export interface CompraDetalleData {
  id: string;
  codigo: string;
  estado: EstadoOrdenCompra;
  observaciones: string | null;
  createdAt: string;
  updatedAt: string;
  proveedor: {
    ruc: string;
    razonSocial: string;
  };
  bodegaDestino: {
    codigo: string;
    nombre: string;
  };
  creadoPor: {
    nombre: string;
    email: string;
  };
  detalles: CompraDetalleLinea[];
  montoTotal: string;
}

interface CompraDetalleProps {
  orden: CompraDetalleData;
  canEdit: boolean;
}

export default function CompraDetalle({ orden, canEdit }: CompraDetalleProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const totalRecibido = orden.detalles.reduce(
    (sum, d) => sum + d.cantidadRecibida,
    0
  );

  const puedeAprobar = canEdit && orden.estado === "BORRADOR";
  const puedeCancelar =
    canEdit &&
    (orden.estado === "BORRADOR" || orden.estado === "APROBADA") &&
    totalRecibido === 0;
  const listaParaRecepcion =
    orden.estado === "APROBADA" || orden.estado === "PARCIAL";

  const handleAprobar = () => {
    if (!puedeAprobar) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await aprobarOrdenCompraAction({ id: orden.id });
      if (!result.ok) {
        setFeedback({ type: "error", text: result.error });
        return;
      }
      setFeedback({
        type: "success",
        text: result.message ?? "Orden aprobada.",
      });
      router.refresh();
    });
  };

  const handleCancelar = () => {
    if (!puedeCancelar) return;
    setFeedback(null);
    startTransition(async () => {
      const result = await cancelarOrdenCompraAction({ id: orden.id });
      if (!result.ok) {
        setFeedback({ type: "error", text: result.error });
        return;
      }
      setFeedback({
        type: "success",
        text: result.message ?? "Orden cancelada.",
      });
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Orden de compra
            </p>
            <h2 className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {orden.codigo}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!canEdit ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800">
                <Eye className="size-3.5" />
                Modo solo lectura (GERENTE)
              </span>
            ) : null}
            <EstadoOrdenCompraBadge estado={orden.estado} />
          </div>
        </div>

        <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Proveedor</p>
            <p className="font-medium text-slate-900">
              {orden.proveedor.razonSocial}
            </p>
            <p className="font-mono text-xs text-slate-500 tabular-nums">
              RUC {orden.proveedor.ruc}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Bodega de destino</p>
            <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {orden.bodegaDestino.codigo}
            </p>
            <p className="text-xs text-slate-600">
              {orden.bodegaDestino.nombre}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Creada por</p>
            <p className="font-medium text-slate-900">
              {orden.creadoPor.nombre}
            </p>
            <p className="text-xs text-slate-500">{orden.creadoPor.email}</p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Fecha de creación</p>
            <p className="font-mono text-sm font-medium text-slate-900 tabular-nums">
              {new Date(orden.createdAt).toLocaleString("es-EC")}
            </p>
          </div>
        </div>

        {orden.observaciones ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            <span className="font-medium text-slate-900">Observaciones: </span>
            {orden.observaciones}
          </div>
        ) : null}
      </section>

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

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-lg font-semibold text-slate-900">
          Líneas de detalle ({orden.detalles.length})
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">SKU</th>
                <th className="py-3 px-4">Producto</th>
                <th className="py-3 px-4 text-right">Ordenadas</th>
                <th className="py-3 px-4 text-right">Recibidas</th>
                <th className="py-3 px-4 text-right">Pendientes</th>
                <th className="py-3 px-4 text-right">Costo Unit.</th>
                <th className="py-3 pl-4 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {orden.detalles.map((linea) => (
                <tr
                  key={linea.id}
                  className="border-b border-slate-100 last:border-0"
                >
                  <td className="py-3 pr-4 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {linea.sku}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900">{linea.nombre}</p>
                    <p className="text-xs text-slate-500">
                      {linea.marca} ·{" "}
                      {linea.requiereSerie ? "Serializado" : "Accesorio"}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {linea.cantidadOrdenada}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {linea.cantidadRecibida}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {Math.max(0, linea.cantidadOrdenada - linea.cantidadRecibida)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    ${linea.costoUnitario}
                  </td>
                  <td className="py-3 pl-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    ${linea.subtotal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-200 pt-4 text-right">
          <p className="text-xs text-slate-500">Total de la orden de compra</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            ${orden.montoTotal}
          </p>
        </div>
      </section>

      <div className="flex flex-wrap justify-end gap-3">
        <Link
          href="/compras"
          className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Volver a compras
        </Link>

        {puedeCancelar ? (
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={handleCancelar}
            className="min-h-11 gap-2 px-4"
          >
            <XCircle className="size-4" />
            {isPending ? "Procesando..." : "Cancelar orden"}
          </Button>
        ) : null}

        {puedeAprobar ? (
          <Button
            type="button"
            disabled={isPending}
            onClick={handleAprobar}
            className="min-h-11 gap-2 bg-indigo-600 px-5 text-white hover:bg-indigo-700"
          >
            <CheckCircle2 className="size-4" />
            {isPending ? "Aprobando..." : "Aprobar orden"}
          </Button>
        ) : null}

        {listaParaRecepcion ? (
          <Link
            href="/recepcion"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
          >
            <PackageCheck className="size-4" />
            Ir a recepción
          </Link>
        ) : null}
      </div>
    </div>
  );
}
