"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createOrdenCompraAction } from "@/actions/compras.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface CompraFormProveedor {
  id: string;
  ruc: string;
  razonSocial: string;
}

export interface CompraFormBodega {
  id: string;
  codigo: string;
  nombre: string;
}

export interface CompraFormProducto {
  id: string;
  sku: string;
  nombre: string;
  requiereSerie: boolean;
  costoPromedio: string;
}

interface LineaDraft {
  productoId: string;
  cantidadOrdenada: string;
  costoUnitario: string;
}

interface CompraFormProps {
  proveedores: CompraFormProveedor[];
  bodegas: CompraFormBodega[];
  productos: CompraFormProducto[];
}

export default function CompraForm({
  proveedores,
  bodegas,
  productos,
}: CompraFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [proveedorId, setProveedorId] = useState("");
  const [bodegaDestinoId, setBodegaDestinoId] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [lineas, setLineas] = useState<LineaDraft[]>([
    { productoId: "", cantidadOrdenada: "1", costoUnitario: "0.00" },
  ]);
  const [error, setError] = useState<string | null>(null);

  const agregarLinea = () => {
    setLineas((prev) => [
      ...prev,
      { productoId: "", cantidadOrdenada: "1", costoUnitario: "0.00" },
    ]);
  };

  const eliminarLinea = (index: number) => {
    setLineas((prev) => prev.filter((_, i) => i !== index));
  };

  const actualizarLinea = (
    index: number,
    campo: keyof LineaDraft,
    valor: string
  ) => {
    setLineas((prev) =>
      prev.map((linea, i) => {
        if (i !== index) return linea;
        if (campo === "productoId") {
          const prod = productos.find((p) => p.id === valor);
          return {
            ...linea,
            productoId: valor,
            costoUnitario:
              prod && Number(prod.costoPromedio) > 0
                ? prod.costoPromedio
                : linea.costoUnitario,
          };
        }
        return { ...linea, [campo]: valor };
      })
    );
  };

  const montoTotal = lineas.reduce((sum, l) => {
    const qty = Number(l.cantidadOrdenada);
    const cost = Number(l.costoUnitario);
    if (!Number.isFinite(qty) || !Number.isFinite(cost)) return sum;
    return sum + Math.max(0, qty) * Math.max(0, cost);
  }, 0);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await createOrdenCompraAction({
        proveedorId,
        bodegaDestinoId,
        observaciones,
        lineas: lineas.map((l) => ({
          productoId: l.productoId,
          cantidadOrdenada: Number(l.cantidadOrdenada),
          costoUnitario: l.costoUnitario,
        })),
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.push(`/compras/${result.data.id}`);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">
          Datos de la orden de compra
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="proveedorId">Proveedor *</Label>
            <select
              id="proveedorId"
              required
              disabled={isPending}
              value={proveedorId}
              onChange={(e) => setProveedorId(e.target.value)}
              className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="">Selecciona un proveedor</option>
              {proveedores.map((prov) => (
                <option key={prov.id} value={prov.id}>
                  {prov.ruc} — {prov.razonSocial}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bodegaDestinoId">Bodega de destino *</Label>
            <select
              id="bodegaDestinoId"
              required
              disabled={isPending}
              value={bodegaDestinoId}
              onChange={(e) => setBodegaDestinoId(e.target.value)}
              className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="">Selecciona una bodega</option>
              {bodegas.map((bod) => (
                <option key={bod.id} value={bod.id}>
                  {bod.codigo} — {bod.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="observaciones">Observaciones (opcional)</Label>
          <Input
            id="observaciones"
            disabled={isPending}
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Referencia de proforma, condiciones de entrega..."
          />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            Detalle de productos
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
          {lineas.map((linea, index) => {
            const subtotal =
              (Number(linea.cantidadOrdenada) || 0) *
              (Number(linea.costoUnitario) || 0);

            return (
              <div
                key={index}
                className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="space-y-1.5 sm:col-span-6">
                  <Label htmlFor={`prod-${index}`}>Producto *</Label>
                  <select
                    id={`prod-${index}`}
                    required
                    disabled={isPending}
                    value={linea.productoId}
                    onChange={(e) =>
                      actualizarLinea(index, "productoId", e.target.value)
                    }
                    className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="">Selecciona un producto</option>
                    {productos.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.sku} — {prod.nombre} (
                        {prod.requiereSerie ? "Serializado" : "Accesorio"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor={`qty-${index}`}>Cantidad *</Label>
                  <Input
                    id={`qty-${index}`}
                    type="number"
                    min={1}
                    step={1}
                    required
                    disabled={isPending}
                    value={linea.cantidadOrdenada}
                    onChange={(e) =>
                      actualizarLinea(index, "cantidadOrdenada", e.target.value)
                    }
                    className="min-h-11 bg-white font-mono tabular-nums"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor={`cost-${index}`}>Costo unit. (USD) *</Label>
                  <Input
                    id={`cost-${index}`}
                    type="text"
                    inputMode="decimal"
                    required
                    disabled={isPending}
                    value={linea.costoUnitario}
                    onChange={(e) =>
                      actualizarLinea(index, "costoUnitario", e.target.value)
                    }
                    className="min-h-11 bg-white font-mono tabular-nums"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:justify-end">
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
                      disabled={isPending}
                      onClick={() => eliminarLinea(index)}
                      aria-label="Eliminar línea"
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
            La orden se creará atómicamente en estado{" "}
            <span className="font-mono font-semibold text-slate-700">
              BORRADOR
            </span>
            .
          </p>
          <div className="text-right">
            <p className="text-xs text-slate-500">Total estimado</p>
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
          onClick={() => router.push("/compras")}
        >
          Cancelar
        </Button>

        <Button
          type="submit"
          disabled={
            isPending ||
            proveedores.length === 0 ||
            bodegas.length === 0 ||
            productos.length === 0
          }
          className="min-h-11 bg-slate-900 text-white hover:bg-slate-800"
        >
          {isPending ? "Registrando orden..." : "Crear orden de compra"}
        </Button>
      </div>
    </form>
  );
}
