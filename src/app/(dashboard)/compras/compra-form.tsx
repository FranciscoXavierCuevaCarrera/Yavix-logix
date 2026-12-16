
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { obtenerProductosSinCostos } from "@/lib/services/productos.service";
import { obtenerProveedores } from "@/lib/services/proveedores.service";
import { crearCompra } from "@/lib/services/compras.service";

import { bodegasMock } from "@/types/bodega";
import type { ProductoSinCostos } from "@/types/producto";
import type { Proveedor } from "@/types/proveedor";
import type { CompraInput } from "@/types/compra";

import { Button } from "@/components/ui/button";

const compraSchema = z.object({
  proveedorId: z.string().min(1, "Selecciona un proveedor."),
  bodegaId: z.string().min(1, "Selecciona una bodega."),
  productoId: z.string().min(1, "Selecciona un producto."),
  cantidad: z.coerce.number().int().positive(
    "La cantidad debe ser mayor que cero."
  ),
});

export default function CompraForm() {
  const router = useRouter();

  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [productos, setProductos] = useState<ProductoSinCostos[]>([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  const [datos, setDatos] = useState({
    proveedorId: "",
    bodegaId: "",
    productoId: "",
    cantidad: "1",
  });

  const bodegasActivas = bodegasMock.filter((bodega) => bodega.activa);

  useEffect(() => {
    async function cargarDatos() {
      try {
        const [resultadoProveedores, resultadoProductos] =
          await Promise.all([
            obtenerProveedores(),
            obtenerProductosSinCostos(),
          ]);

        setProveedores(
          resultadoProveedores.filter((proveedor) => proveedor.activo)
        );

        setProductos(
          resultadoProductos.filter((producto) => producto.activo)
        );
      } catch {
        setError("No se pudieron cargar los datos del formulario.");
      } finally {
        setCargando(false);
      }
    }

    cargarDatos();
  }, []);

  function actualizarCampo(campo: string, valor: string) {
    setDatos((actuales) => ({
      ...actuales,
      [campo]: valor,
    }));
  }

  async function manejarEnvio(
    evento: React.FormEvent<HTMLFormElement>
  ) {
    evento.preventDefault();
    setError("");
    setErrores({});

    const resultado = compraSchema.safeParse(datos);

    if (!resultado.success) {
      const nuevosErrores: Record<string, string> = {};

      resultado.error.issues.forEach((issue) => {
        const campo = String(issue.path[0]);
        nuevosErrores[campo] = issue.message;
      });

      setErrores(nuevosErrores);
      return;
    }

    const datosCompra: CompraInput = {
      proveedorId: resultado.data.proveedorId,
      bodegaId: resultado.data.bodegaId,
      lineas: [
        {
          productoId: resultado.data.productoId,
          cantidadOrdenada: resultado.data.cantidad,
        },
      ],
    };

    try {
      setGuardando(true);
      await crearCompra(datosCompra);
      router.push("/compras");
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo crear la orden de compra."
      );
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) {
    return <p>Cargando datos del formulario...</p>;
  }

  return (
    <form onSubmit={manejarEnvio} className="space-y-6">
      <section className="space-y-4 rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Datos de la orden</h2>

        <div className="space-y-2">
          <label htmlFor="proveedorId" className="text-sm font-medium">
            Proveedor *
          </label>

          <select
            id="proveedorId"
            value={datos.proveedorId}
            onChange={(e) =>
              actualizarCampo("proveedorId", e.target.value)
            }
            className="w-full rounded-md border bg-background min-h-11 px-3 py-2 text-sm"
          >
            <option value="">Selecciona un proveedor</option>
            {proveedores.map((proveedor) => (
              <option key={proveedor.id} value={proveedor.id}>
                {proveedor.razonSocial}
              </option>
            ))}
          </select>

          {errores.proveedorId && (
            <p className="text-sm text-destructive">
              {errores.proveedorId}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="bodegaId" className="text-sm font-medium">
            Bodega de destino *
          </label>

          <select
            id="bodegaId"
            value={datos.bodegaId}
            onChange={(e) =>
              actualizarCampo("bodegaId", e.target.value)
            }
            className="w-full rounded-md border bg-background min-h-11 px-3 py-2 text-sm"
          >
            <option value="">Selecciona una bodega</option>
            {bodegasActivas.map((bodega) => (
              <option key={bodega.id} value={bodega.id}>
                {bodega.codigo} - {bodega.nombre}
              </option>
            ))}
          </select>

          {errores.bodegaId && (
            <p className="text-sm text-destructive">
              {errores.bodegaId}
            </p>
          )}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Producto de la compra</h2>

        <div className="space-y-2">
          <label htmlFor="productoId" className="text-sm font-medium">
            Producto *
          </label>

          <select
            id="productoId"
            value={datos.productoId}
            onChange={(e) =>
              actualizarCampo("productoId", e.target.value)
            }
            className="w-full rounded-md border bg-background min-h-11 px-3 py-2 text-sm"
          >
            <option value="">Selecciona un producto</option>
            {productos.map((producto) => (
              <option key={producto.id} value={producto.id}>
                {producto.sku} - {producto.nombre}
              </option>
            ))}
          </select>

          {errores.productoId && (
            <p className="text-sm text-destructive">
              {errores.productoId}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="cantidad" className="text-sm font-medium">
            Cantidad *
          </label>

          <input
            id="cantidad"
            type="number"
            min="1"
            step="1"
            value={datos.cantidad}
            onChange={(e) =>
              actualizarCampo("cantidad", e.target.value)
            }
            className="w-full rounded-md border bg-background min-h-11 px-3 py-2 text-sm"
          />

          {errores.cantidad && (
            <p className="text-sm text-destructive">
              {errores.cantidad}
            </p>
          )}
        </div>
      </section>

      <p className="text-sm text-muted-foreground">
        La orden se registrará inicialmente con estado PENDIENTE.
      </p>

      {error && (
        <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <Button className="min-h-11"
          type="button"
          variant="outline"
          onClick={() => router.push("/compras")}
        >
          Cancelar
        </Button>

        <Button className="min-h-11"
          type="submit"
          disabled={
            guardando ||
            proveedores.length === 0 ||
            productos.length === 0 ||
            bodegasActivas.length === 0
          }
        >
          {guardando ? "Registrando..." : "Crear orden de compra"}
        </Button>
      </div>
    </form>
  );
}