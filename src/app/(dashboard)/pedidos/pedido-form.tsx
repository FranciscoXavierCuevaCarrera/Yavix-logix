
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
    obtenerProductosSinCostos,
} from "@/lib/services/productos.service";
import { crearPedido } from "@/lib/services/pedidos.service";
import type { PedidoInput } from "@/types/pedido";
import type { ProductoSinCostos } from "@/types/producto";
import { Button } from "@/components/ui/button";

const pedidoSchema = z.object({
    clienteNombre: z.string().trim().min(1, "Ingresa el nombre del cliente."),
    clienteDocumento: z.string().trim().min(1, "Ingresa el documento del cliente."),
    clienteTelefono: z.string(),
    clienteDireccion: z.string().trim().min(1, "Ingresa la dirección del cliente."),
    clienteCiudad: z.string().trim().min(1, "Ingresa la ciudad del cliente."),
    productoId: z.string().min(1, "Selecciona un producto."),
    cantidad: z.coerce.number().int().positive("La cantidad debe ser mayor que cero."),
});

export default function PedidoForm() {
    const router = useRouter();

    const [productos, setProductos] = useState<ProductoSinCostos[]>([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState("");
    const [errores, setErrores] = useState<Record<string, string>>({});
    const [datos, setDatos] = useState({
        clienteNombre: "",
        clienteDocumento: "",
        clienteTelefono: "",
        clienteDireccion: "",
        clienteCiudad: "",
        productoId: "",
        cantidad: "1",
    });

    useEffect(() => {
        async function cargarProductos() {
            try {
                const resultado = await obtenerProductosSinCostos();
                setProductos(resultado.filter((producto) => producto.activo));
            } catch {
                setError("No se pudieron cargar los productos.");
            } finally {
                setCargando(false);
            }
        }

        cargarProductos();
    }, []);

    const productoSeleccionado = productos.find(
        (producto) => producto.id === datos.productoId
    );

    const formatoPrecio = (valor: number) =>
        new Intl.NumberFormat("es-EC", {
            style: "currency",
            currency: "USD",
        }).format(valor);

    function actualizarCampo(campo: string, valor: string) {
        setDatos((actuales) => ({
            ...actuales,
            [campo]: valor,
        }));
    }

    async function manejarEnvio(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        setError("");
        setErrores({});

        const resultado = pedidoSchema.safeParse(datos);

        if (!resultado.success) {
            const nuevosErrores: Record<string, string> = {};

            resultado.error.issues.forEach((issue) => {
                const campo = String(issue.path[0]);
                nuevosErrores[campo] = issue.message;
            });

            setErrores(nuevosErrores);
            return;
        }

        const datosPedido: PedidoInput = {
            ...resultado.data,
        };

        try {
            setGuardando(true);
            await crearPedido(datosPedido);
            router.push("/pedidos");
            router.refresh();
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "No se pudo crear el pedido."
            );
        } finally {
            setGuardando(false);
        }
    }

    if (cargando) {
        return <p>Cargando productos...</p>;
    }

    return (
        <form onSubmit={manejarEnvio} className="space-y-6">
            <section className="space-y-4 rounded-lg border p-5">
                <h2 className="text-lg font-semibold">Datos del cliente</h2>

                <div className="space-y-2">
                    <label htmlFor="clienteNombre" className="text-sm font-medium">
                        Nombre completo *
                    </label>
                    <input
                        id="clienteNombre"
                        value={datos.clienteNombre}
                        onChange={(e) => actualizarCampo("clienteNombre", e.target.value)}
                        className="w-full rounded-md border bg-background min-h-11 min-h-11 min-h-11 px-3 py-2 text-sm"
                    />
                    {errores.clienteNombre && (
                        <p className="text-sm text-destructive">{errores.clienteNombre}</p>
                    )}
                </div>

                <div className="space-y-2">
                    <label htmlFor="clienteDocumento" className="text-sm font-medium">
                        Cédula o RUC *
                    </label>
                    <input
                        id="clienteDocumento"
                        value={datos.clienteDocumento}
                        onChange={(e) => actualizarCampo("clienteDocumento", e.target.value)}
                        className="w-full rounded-md border bg-background min-h-11 min-h-11 min-h-11 px-3 py-2 text-sm font-mono"
                    />
                    {errores.clienteDocumento && (
                        <p className="text-sm text-destructive">{errores.clienteDocumento}</p>
                    )}
                </div>

                <div className="space-y-2">
                    <label htmlFor="clienteTelefono" className="text-sm font-medium">
                        Teléfono
                    </label>
                    <input
                        id="clienteTelefono"
                        value={datos.clienteTelefono}
                        onChange={(e) => actualizarCampo("clienteTelefono", e.target.value)}
                        className="w-full rounded-md border bg-background min-h-11 min-h-11 min-h-11 px-3 py-2 text-sm"
                    />
                </div>

                <div className="space-y-2">
                    <label htmlFor="clienteDireccion" className="text-sm font-medium">
                        Dirección *
                    </label>
                    <input
                        id="clienteDireccion"
                        value={datos.clienteDireccion}
                        onChange={(e) => actualizarCampo("clienteDireccion", e.target.value)}
                        className="w-full rounded-md border bg-background min-h-11 px-3 py-2 text-sm"
                    />
                    {errores.clienteDireccion && (
                        <p className="text-sm text-destructive">{errores.clienteDireccion}</p>
                    )}
                </div>

                <div className="space-y-2">
                    <label htmlFor="clienteCiudad" className="text-sm font-medium">
                        Ciudad *
                    </label>
                    <input
                        id="clienteCiudad"
                        value={datos.clienteCiudad}
                        onChange={(e) => actualizarCampo("clienteCiudad", e.target.value)}
                        placeholder="Ej. Quito"
                        className="w-full rounded-md border bg-background min-h-11 px-3 py-2 text-sm"
                    />
                    {errores.clienteCiudad && (
                        <p className="text-sm text-destructive">{errores.clienteCiudad}</p>
                    )}
                </div>
            </section>

            <section className="space-y-4 rounded-lg border p-5">
                <h2 className="text-lg font-semibold">Producto del pedido</h2>

                <div className="space-y-2">
                    <label htmlFor="productoId" className="text-sm font-medium">
                        Producto *
                    </label>
                    <select
                        id="productoId"
                        value={datos.productoId}
                        onChange={(e) => actualizarCampo("productoId", e.target.value)}
                        className="w-full rounded-md border bg-background min-h-11 min-h-11 px-3 py-2 text-sm"
                    >
                        <option value="">Selecciona un producto</option>
                        {productos.map((producto) => (
                            <option key={producto.id} value={producto.id}>
                                {producto.sku} - {producto.nombre}
                            </option>
                        ))}
                    </select>
                    {errores.productoId && (
                        <p className="text-sm text-destructive">{errores.productoId}</p>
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
                        onChange={(e) => actualizarCampo("cantidad", e.target.value)}
                        className="w-full rounded-md border bg-background min-h-11 min-h-11 px-3 py-2 text-sm"
                    />
                    {errores.cantidad && (
                        <p className="text-sm text-destructive">{errores.cantidad}</p>
                    )}
                </div>

                {productoSeleccionado && (
                    <div className="rounded-md bg-muted p-4 space-y-2">
                        <p className="text-sm">
                            Precio unitario:{" "}
                            <strong>{formatoPrecio(productoSeleccionado.precioVenta)}</strong>
                        </p>
                        <p className="text-sm">
                            Total:{" "}
                            <strong>
                                {formatoPrecio(
                                    productoSeleccionado.precioVenta *
                                    (Number(datos.cantidad) || 0)
                                )}
                            </strong>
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
                <Button className="min-h-11"
                    type="button"
                    variant="outline"
                    onClick={() => router.push("/pedidos")}
                >
                    Cancelar
                </Button>

                <Button className="min-h-11" type="submit" disabled={guardando || productos.length === 0}>
                    {guardando ? "Registrando..." : "Registrar pedido"}
                </Button>
            </div>
        </form>
    );
}
