
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    obtenerPedidos,
    cancelarPedido,
    cambiarEstadoPedido,
} from "@/lib/services/pedidos.service";
import type { Pedido } from "@/types/pedido";
import { EstadoChip } from "@/components/shared/estado_chip";
import { Button } from "@/components/ui/button";

export default function PedidosClient() {
    const [pedidos, setPedidos] = useState<Pedido[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");

    async function cargarPedidos() {
        try {
            setCargando(true);
            setError("");
            const resultado = await obtenerPedidos();
            setPedidos(resultado);
        } catch {
            setError("No se pudieron cargar los pedidos.");
        } finally {
            setCargando(false);
        }
    }

    useEffect(() => {
        cargarPedidos();
    }, []);

    async function manejarCancelacion(id: string) {
        const confirmar = window.confirm(
            "¿Estás seguro de que deseas cancelar este pedido?"
        );

        if (!confirmar) return;

        try {
            await cancelarPedido(id);
            await cargarPedidos();
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "No se pudo cancelar el pedido."
            );
        }
    }

    async function manejarPreparacion(id: string) {
        try {
            setError("");
            await cambiarEstadoPedido(id, "EN_PREPARACION");
            await cargarPedidos();
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "No se pudo preparar el pedido."
            );
        }
    }

    function formatoFecha(fecha: string) {
        return new Intl.DateTimeFormat("es-EC", {
            dateStyle: "medium",
        }).format(new Date(fecha));
    }

    if (cargando) {
        return <p className="p-4">Cargando pedidos...</p>;
    }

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
                    className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
                >
                    Crear pedido
                </Link>
            </div>

            {error && (
                <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    {error}
                </p>
            )}

            <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                    <thead className="bg-muted">
                        <tr className="text-left">
                            <th className="p-3">Código</th>
                            <th className="p-3">Producto</th>
                            <th className="p-3">Cantidad</th>
                            <th className="p-3">Fecha</th>
                            <th className="p-3">Estado</th>
                            <th className="p-3">Acciones</th>
                        </tr>
                    </thead>

                    <tbody>
                        {pedidos.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={6}
                                    className="p-6 text-center text-muted-foreground"
                                >
                                    No hay pedidos registrados.
                                </td>
                            </tr>
                        ) : (
                            pedidos.map((pedido) => (
                                <tr key={pedido.id} className="border-t">
                                    <td className="p-3 font-mono tabular-nums">
                                        {pedido.codigo}
                                    </td>

                                    <td className="p-3">
                                        <p>{pedido.productoNombre}</p>
                                        <p className="font-mono text-xs text-muted-foreground">
                                            {pedido.productoSku}
                                        </p>
                                    </td>

                                    <td className="p-3">{pedido.cantidad}</td>

                                    <td className="p-3">
                                        {formatoFecha(pedido.fechaCreacion)}
                                    </td>

                                    <td className="p-3">
                                        <EstadoChip estado={pedido.estado} />
                                    </td>

                                    <td className="p-3">
                                        <div className="flex flex-wrap gap-2">
                                            {pedido.estado === "PENDIENTE_DESPACHO" && (
                                                <Button
                                                    size="sm"
                                                    onClick={() => manejarPreparacion(pedido.id)}
                                                >
                                                    Preparar
                                                </Button>
                                            )}

                                            {pedido.estado === "EN_PREPARACION" && (
                                                <Link
                                                    href="/despachos"
                                                    className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90"
                                                >
                                                    Ir a despachos
                                                </Link>
                                            )}

                                            {(pedido.estado === "PENDIENTE_DESPACHO" ||
                                                pedido.estado === "EN_PREPARACION") && (
                                                    <Button
                                                        variant="destructive"
                                                        size="sm"
                                                        onClick={() => manejarCancelacion(pedido.id)}
                                                    >
                                                        Cancelar
                                                    </Button>
                                                )}

                                            {pedido.estado === "DESPACHADO" && (
                                                <span className="text-muted-foreground">—</span>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
