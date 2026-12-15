"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  obtenerCompraPorId,
  cancelarCompra,
} from "@/lib/services/compras.service";

import { obtenerProveedores } from "@/lib/services/proveedores.service";
import { obtenerProductosSinCostos } from "@/lib/services/productos.service";

import { bodegasMock } from "@/types/bodega";
import type { Compra } from "@/types/compra";
import type { Proveedor } from "@/types/proveedor";
import type { ProductoSinCostos } from "@/types/producto";

import { EstadoChip } from "@/components/shared/estado_chip";
import { EstadoCarga } from "@/components/shared/estado_carga";
import { EstadoError } from "@/components/shared/estado_error";
import { EstadoVacio } from "@/components/shared/estado_vacio";
import { Button } from "@/components/ui/button";
import { puedeVerCostos } from "@/lib/permissions";
import { useRol } from "@/lib/rol-context";

type CompraDetalleProps = {
  id: string;
};

export default function CompraDetalle({ id }: CompraDetalleProps) {
  const router = useRouter();
  const rol = useRol();
  const mostrarCostos = puedeVerCostos(rol);
  const [compra, setCompra] = useState<Compra | null>(null);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [productos, setProductos] = useState<ProductoSinCostos[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [errorCarga, setErrorCarga] = useState("");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    async function cargarDatos() {
      try {
        setCargando(true);
        setErrorCarga("");

        const [resultadoCompra, resultadoProveedores, resultadoProductos] =
          await Promise.all([
            obtenerCompraPorId(id),
            obtenerProveedores(),
            obtenerProductosSinCostos(),
          ]);

        setCompra(resultadoCompra);
        setProveedores(resultadoProveedores);
        setProductos(resultadoProductos);
      } catch {
        setErrorCarga("No se pudo cargar la información de la compra.");
      } finally {
        setCargando(false);
      }
    }

    cargarDatos();
  }, [id, intento]);

  async function manejarCancelacion() {
    if (!compra) return;

    const confirmar = window.confirm(
      "¿Estás seguro de cancelar esta orden de compra?"
    );

    if (!confirmar) return;

    try {
      setGuardando(true);
      setError("");

      const compraActualizada = await cancelarCompra(compra.id);
      setCompra(compraActualizada);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo cancelar la orden."
      );
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) {
    return <EstadoCarga mensaje="Cargando información de la compra..." />;
  }

  if (errorCarga) {
    return (
      <EstadoError
        mensaje={errorCarga}
        onReintentar={() => setIntento((actual) => actual + 1)}
      />
    );
  }

  if (!compra) {
    return (
      <div className="space-y-4">
        <EstadoVacio titulo="No se encontró la orden de compra." />
        <Button
          variant="outline"
          className="h-11 px-4"
          onClick={() => router.push("/compras")}
        >
          Volver a compras
        </Button>
      </div>
    );
  }

  const proveedor = proveedores.find(
    (item) => item.id === compra.proveedorId
  );

  const bodega = bodegasMock.find(
    (item) => item.id === compra.bodegaId
  );

  const puedeCancelar =
    compra.estado === "BORRADOR" || compra.estado === "PENDIENTE";

  function nombreProducto(productoId: string) {
    const producto = productos.find((item) => item.id === productoId);

    return producto
      ? `${producto.sku} - ${producto.nombre}`
      : "Producto no encontrado";
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Orden de compra</p>
            <h2 className="text-xl font-bold font-mono tabular-nums">
              {compra.codigo}
            </h2>
          </div>

          <EstadoChip estado={compra.estado} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-sm text-muted-foreground">Proveedor</p>
            <p className="font-medium">
              {proveedor?.razonSocial || "Proveedor no encontrado"}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">Bodega de destino</p>
            <p className="font-medium">
              {bodega?.nombre || "Bodega no encontrada"}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">Fecha de creación</p>
            <p className="font-medium">
              {new Date(`${compra.fecha}T00:00:00`).toLocaleDateString("es-EC")}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border p-5 space-y-4">
        <h2 className="text-lg font-semibold">Productos de la orden</h2>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-3 pr-4">Producto</th>
                <th className="py-3 px-4 text-right">Ordenadas</th>
                <th className="py-3 px-4 text-right">Recibidas</th>
                <th className="py-3 pl-4 text-right">Pendientes</th>
              </tr>
            </thead>

            <tbody>
              {compra.lineas.map((linea, indice) => (
                <tr key={`${linea.productoId}-${indice}`} className="border-b last:border-0">
                  <td className="py-3 pr-4 font-medium">
                    {nombreProducto(linea.productoId)}
                  </td>

                  <td className="py-3 px-4 text-right tabular-nums">
                    {linea.cantidadOrdenada}
                  </td>

                  <td className="py-3 px-4 text-right tabular-nums">
                    {linea.cantidadRecibida}
                  </td>

                  <td className="py-3 pl-4 text-right tabular-nums">
                    {linea.cantidadOrdenada - linea.cantidadRecibida}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {mostrarCostos && (
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Total de la compra</p>
            <p className="text-xl font-bold tabular-nums">
              ${compra.total.toFixed(2)}
            </p>
          </div>
        )}
      </section>

      {error && (
        <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          className="h-11 px-4"
          onClick={() => router.push("/compras")}
        >
          Volver a compras
        </Button>

        {puedeCancelar && (
          <Button
            type="button"
            variant="destructive"
            className="h-11 px-4"
            disabled={guardando}
            onClick={manejarCancelacion}
          >
            {guardando ? "Cancelando..." : "Cancelar orden"}
          </Button>
        )}

        {(compra.estado === "PENDIENTE" || compra.estado === "PARCIAL") && (
          <Button
            type="button"
            className="h-11 px-4"
            onClick={() => router.push("/recepcion")}
          >
            Ir a recepción
          </Button>
        )}
      </div>
    </div>
  );
}