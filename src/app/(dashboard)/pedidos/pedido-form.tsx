"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createPedidoVentaAction } from "@/actions/pedidos.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface PedidoFormBodega {
  id: string;
  codigo: string;
  nombre: string;
}

export interface PedidoFormProducto {
  id: string;
  sku: string;
  nombre: string;
  requiereSerie: boolean;
  precioVenta: string;
}

interface LineaDraft {
  productoId: string;
  cantidad: string;
}

export default function PedidoForm({
  bodegas,
  productos,
}: {
  bodegas: PedidoFormBodega[];
  productos: PedidoFormProducto[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [clienteNombre, setClienteNombre] = useState("");
  const [clienteDocumento, setClienteDocumento] = useState("");
  const [clienteTelefono, setClienteTelefono] = useState("");
  const [clienteDireccion, setClienteDireccion] = useState("");
  const [bodegaId, setBodegaId] = useState("");
  const [lineas, setLineas] = useState<LineaDraft[]>([
    { productoId: "", cantidad: "1" },
  ]);
  const [error, setError] = useState<string | null>(null);

  const agregarLinea = () => {
    setLineas((prev) => [...prev, { productoId: "", cantidad: "1" }]);
  };

  const eliminarLinea = (idx: number) => {
    setLineas((prev) => prev.filter((_, i) => i !== idx));
  };

  const actualizarLinea = (
    idx: number,
    campo: keyof LineaDraft,
    valor: string
  ) => {
    setLineas((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, [campo]: valor } : l))
    );
  };

  const montoTotal = lineas.reduce((sum, l) => {
    const prod = productos.find((p) => p.id === l.productoId);
    const qty = Number(l.cantidad);
    if (!prod || !Number.isFinite(qty)) return sum;
    return sum + Math.max(0, qty) * Number(prod.precioVenta);
  }, 0);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await createPedidoVentaAction({
        clienteNombre,
        clienteDocumento,
        clienteTelefono,
        clienteDireccion,
        bodegaId,
        lineas: lineas.map((l) => ({
          productoId: l.productoId,
          cantidad: Number(l.cantidad),
        })),
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      router.push("/pedidos");
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">
          Datos del cliente y bodega de despacho
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ped-nombre">Nombre completo *</Label>
            <Input
              id="ped-nombre"
              required
              disabled={isPending}
              value={clienteNombre}
              onChange={(e) => setClienteNombre(e.target.value)}
              placeholder="María Fernanda López"
              className="min-h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ped-doc">Cédula / RUC *</Label>
            <Input
              id="ped-doc"
              required
              disabled={isPending}
              value={clienteDocumento}
              onChange={(e) => setClienteDocumento(e.target.value)}
              placeholder="1712345678"
              className="min-h-11 font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ped-tel">Teléfono</Label>
            <Input
              id="ped-tel"
              disabled={isPending}
              value={clienteTelefono}
              onChange={(e) => setClienteTelefono(e.target.value)}
              placeholder="+593 99 123 4567"
              className="min-h-11 font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ped-bodega">Bodega de despacho *</Label>
            <select
              id="ped-bodega"
              required
              disabled={isPending}
              value={bodegaId}
              onChange={(e) => setBodegaId(e.target.value)}
              className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="">Selecciona una bodega</option>
              {bodegas.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.codigo} — {b.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ped-dir">Dirección de entrega *</Label>
          <Input
            id="ped-dir"
            required
            disabled={isPending}
            value={clienteDireccion}
            onChange={(e) => setClienteDireccion(e.target.value)}
            placeholder="Av. República E7-120 y Diego de Almagro, Quito"
            className="min-h-11"
          />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            Productos solicitados
          </h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={agregarLinea}
            className="gap-1.5"
          >
            <Plus className="size-4" />
            Agregar línea
          </Button>
        </div>

        <div className="space-y-3">
          {lineas.map((linea, idx) => {
            const prod = productos.find((p) => p.id === linea.productoId);
            const subtotal = prod
              ? (Number(linea.cantidad) || 0) * Number(prod.precioVenta)
              : 0;

            return (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="space-y-1 sm:col-span-7">
                  <Label htmlFor={`ped-prod-${idx}`}>Producto *</Label>
                  <select
                    id={`ped-prod-${idx}`}
                    required
                    disabled={isPending}
                    value={linea.productoId}
                    onChange={(e) =>
                      actualizarLinea(idx, "productoId", e.target.value)
                    }
                    className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="">Selecciona un producto</option>
                    {productos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.nombre} (${p.precioVenta})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor={`ped-qty-${idx}`}>Cantidad *</Label>
                  <Input
                    id={`ped-qty-${idx}`}
                    type="number"
                    min={1}
                    required
                    disabled={isPending}
                    value={linea.cantidad}
                    onChange={(e) =>
                      actualizarLinea(idx, "cantidad", e.target.value)
                    }
                    className="min-h-11 bg-white font-mono tabular-nums"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-end">
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">Subtotal</p>
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      ${subtotal.toFixed(2)}
                    </p>
                  </div>
                  {lineas.length > 1 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => eliminarLinea(idx)}
                      className="border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-4">
          <p className="text-xs text-slate-500">
            El pedido iniciará en{" "}
            <span className="font-mono font-semibold text-slate-700">
              PENDIENTE_DESPACHO
            </span>
            .
          </p>
          <div className="text-right">
            <p className="text-xs text-slate-500">Total del pedido</p>
            <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
              ${montoTotal.toFixed(2)}
            </p>
          </div>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          className="min-h-11"
          onClick={() => router.push("/pedidos")}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={isPending || bodegas.length === 0 || productos.length === 0}
          className="min-h-11 bg-slate-900 text-white hover:bg-slate-800"
        >
          {isPending ? "Registrando pedido..." : "Registrar pedido"}
        </Button>
      </div>
    </form>
  );
}
