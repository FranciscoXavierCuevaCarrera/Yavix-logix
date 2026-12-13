
"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { BarcodeScannerInput } from "@/components/scanner/barcode-scanner-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    obtenerPedidos,
    despacharPedido,
} from "@/lib/services/pedidos.service";
import { obtenerUnidadPorSerie } from "@/lib/services/inventario.service";
import type { Pedido } from "@/types/pedido";

type UnidadEscaneada = {
    codigo: string;
    unidadId: string;
};

export default function DespachosClient() {
    const [pedidos, setPedidos] = useState<Pedido[]>([]);
    const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState("");
    const [transportista, setTransportista] = useState("");
    const [guiaEnvio, setGuiaEnvio] = useState("");
    const [unidadesEscaneadas, setUnidadesEscaneadas] = useState<
        UnidadEscaneada[]
    >([]);
    const [mensaje, setMensaje] = useState("");
    const [tipoMensaje, setTipoMensaje] = useState<"error" | "exito">("error");
    const [cargando, setCargando] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [turnoActivo, setTurnoActivo] = useState(false);
    const [feedback, setFeedback] = useState<"correcto" | "error" | "">("");

    const audioRef = useRef<AudioContext | null>(null);

    async function cargarPedidos() {
        try {
            const resultado = await obtenerPedidos();
            setPedidos(resultado);
        } catch {
            setMensaje("No se pudieron cargar los pedidos.");
            setTipoMensaje("error");
        } finally {
            setCargando(false);
        }
    }

    useEffect(() => {
        void cargarPedidos();
    }, []);

    const pedidoSeleccionado = pedidos.find(
        (pedido) => pedido.id === pedidoSeleccionadoId
    );

    function reproducirSonido(tipo: "correcto" | "error") {
        const audio = audioRef.current;

        if (!audio) return;

        const frecuencia = tipo === "correcto" ? 880 : 220;
        const cantidad = tipo === "correcto" ? 1 : 2;

        for (let i = 0; i < cantidad; i++) {
            const inicio = audio.currentTime + i * 0.16;
            const oscilador = audio.createOscillator();
            const volumen = audio.createGain();

            oscilador.frequency.value = frecuencia;
            volumen.gain.setValueAtTime(0.12, inicio);
            volumen.gain.exponentialRampToValueAtTime(0.001, inicio + 0.1);

            oscilador.connect(volumen);
            volumen.connect(audio.destination);

            oscilador.start(inicio);
            oscilador.stop(inicio + 0.1);
        }
    }

    async function activarTurno() {
        try {
            const audio = new AudioContext();
            await audio.resume();

            audioRef.current = audio;
            setTurnoActivo(true);
            setMensaje("Turno activado. Ya puedes escanear unidades.");
            setTipoMensaje("exito");
        } catch {
            setMensaje("No se pudieron activar las alertas de audio.");
            setTipoMensaje("error");
        }
    }

    function mostrarFeedback(tipo: "correcto" | "error") {
        setFeedback(tipo);
        window.setTimeout(() => {
            setFeedback("");
        }, 500);
    }

    async function manejarEscaneo(codigo: string) {
        if (!pedidoSeleccionado) {
            setMensaje("Primero selecciona un pedido.");
            setTipoMensaje("error");
            reproducirSonido("error");
            mostrarFeedback("error");
            return;
        }

        if (unidadesEscaneadas.length >= pedidoSeleccionado.cantidad) {
            setMensaje("Ya escaneaste todas las unidades de este pedido.");
            setTipoMensaje("error");
            reproducirSonido("error");
            mostrarFeedback("error");
            return;
        }

        try {
            const unidad = await obtenerUnidadPorSerie(codigo);

            if (!unidad) {
                throw new Error(`No existe una unidad con el código ${codigo}.`);
            }

            if (unidad.productoId !== pedidoSeleccionado.productoId) {
                throw new Error("La unidad no pertenece al producto del pedido.");
            }

            if (unidad.estado !== "DISPONIBLE") {
                throw new Error(`La unidad ${codigo} no está disponible.`);
            }

            const repetida = unidadesEscaneadas.some(
                (item) => item.unidadId === unidad.id
            );

            if (repetida) {
                throw new Error("Esta unidad ya fue escaneada.");
            }

            setUnidadesEscaneadas((actuales) => [
                ...actuales,
                { codigo, unidadId: unidad.id },
            ]);

            setMensaje(
                `Unidad agregada correctamente: ${codigo} (${unidadesEscaneadas.length + 1} de ${pedidoSeleccionado.cantidad}).`
            );
            setTipoMensaje("exito");
            reproducirSonido("correcto");
            mostrarFeedback("correcto");
        } catch (error) {
            setMensaje(
                error instanceof Error
                    ? error.message
                    : "No se pudo validar la unidad."
            );
            setTipoMensaje("error");
            reproducirSonido("error");
            mostrarFeedback("error");
        }
    }

    function quitarUnidad(unidadId: string) {
        setUnidadesEscaneadas((actuales) =>
            actuales.filter((unidad) => unidad.unidadId !== unidadId)
        );
        setMensaje("Unidad retirada de la lista.");
        setTipoMensaje("exito");
    }

    async function manejarDespacho(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!pedidoSeleccionado) {
            setMensaje("Selecciona un pedido para continuar.");
            setTipoMensaje("error");
            return;
        }

        if (unidadesEscaneadas.length !== pedidoSeleccionado.cantidad) {
            setMensaje(
                `Debes escanear exactamente ${pedidoSeleccionado.cantidad} unidad(es).`
            );
            setTipoMensaje("error");
            return;
        }

        try {
            setEnviando(true);
            setMensaje("");

            await despacharPedido(pedidoSeleccionado.id, {
                transportista,
                guia: guiaEnvio,
                series: unidadesEscaneadas.map((unidad) => unidad.codigo),
            });

            setPedidoSeleccionadoId("");
            setTransportista("");
            setGuiaEnvio("");
            setUnidadesEscaneadas([]);

            await cargarPedidos();

            setMensaje("Pedido despachado correctamente.");
            setTipoMensaje("exito");
        } catch (error) {
            setMensaje(
                error instanceof Error
                    ? error.message
                    : "No se pudo completar el despacho."
            );
            setTipoMensaje("error");
        } finally {
            setEnviando(false);
        }
    }

    if (cargando) {
        return <p className="p-4">Cargando pedidos...</p>;
    }

    const pedidosPreparados = pedidos.filter(
        (pedido) => pedido.estado === "EN_PREPARACION"
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    Despachos
                </h1>
                <p className="text-sm text-slate-600">
                    Prepara y registra la salida de las unidades de cada pedido.
                </p>
            </div>

            {mensaje && (
                <div
                    role="alert"
                    className={`rounded-md border p-3 text-sm ${tipoMensaje === "error"
                            ? "border-red-300 bg-red-50 text-red-700"
                            : "border-green-300 bg-green-50 text-green-700"
                        }`}
                >
                    {mensaje}
                </div>
            )}

            <div className="rounded-lg border bg-white p-4">
                <h2 className="mb-2 font-semibold text-slate-900">
                    Activación del turno
                </h2>
                <p className="mb-3 text-sm text-slate-600">
                    Activa las alertas de audio antes de comenzar a escanear.
                </p>

                <Button
                    type="button"
                    onClick={activarTurno}
                    disabled={turnoActivo}
                >
                    {turnoActivo
                        ? "Turno activo"
                        : "Iniciar turno (Activar alertas de audio)"}
                </Button>
            </div>

            <form onSubmit={manejarDespacho} className="space-y-6">
                <div className="rounded-lg border bg-white p-4">
                    <h2 className="mb-3 font-semibold text-slate-900">
                        1. Seleccionar pedido
                    </h2>

                    <label
                        htmlFor="pedido"
                        className="mb-2 block text-sm font-medium"
                    >
                        Pedido en preparación
                    </label>

                    <select
                        id="pedido"
                        value={pedidoSeleccionadoId}
                        onChange={(event) => {
                            setPedidoSeleccionadoId(event.target.value);
                            setUnidadesEscaneadas([]);
                            setTransportista("");
                            setGuiaEnvio("");
                            setMensaje("");
                        }}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    >
                        <option value="">Selecciona un pedido</option>
                        {pedidosPreparados.map((pedido) => (
                            <option key={pedido.id} value={pedido.id}>
                                {pedido.codigo} - {pedido.productoNombre}
                            </option>
                        ))}
                    </select>

                    {pedidosPreparados.length === 0 && (
                        <p className="mt-2 text-sm text-muted-foreground">
                            No hay pedidos pendientes de despacho en preparación.
                        </p>
                    )}

                    {pedidoSeleccionado && (
                        <div className="mt-4 space-y-2 rounded-md bg-slate-50 p-3 text-sm">
                            <p>
                                <strong>Cliente:</strong>{" "}
                                {pedidoSeleccionado.clienteNombre}
                            </p>
                            <p>
                                <strong>Dirección:</strong>{" "}
                                {pedidoSeleccionado.clienteDireccion}
                            </p>
                            <p>
                                <strong>Teléfono:</strong>{" "}
                                {pedidoSeleccionado.clienteTelefono}
                            </p>
                            <p>
                                <strong>Producto:</strong>{" "}
                                {pedidoSeleccionado.productoNombre}
                            </p>
                            <p>
                                <strong>SKU:</strong>{" "}
                                <span className="font-mono tabular-nums">
                                    {pedidoSeleccionado.productoSku}
                                </span>
                            </p>
                            <p>
                                <strong>Cantidad requerida:</strong>{" "}
                                {pedidoSeleccionado.cantidad}
                            </p>
                        </div>
                    )}
                </div>

                <div className="rounded-lg border bg-white p-4">
                    <h2 className="mb-3 font-semibold text-slate-900">
                        2. Datos del envío
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="transportista"
                                className="mb-2 block text-sm font-medium"
                            >
                                Transportista
                            </label>
                            <Input
                                id="transportista"
                                value={transportista}
                                onChange={(event) =>
                                    setTransportista(event.target.value)
                                }
                                placeholder="Nombre del transportista"
                                required
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="guia"
                                className="mb-2 block text-sm font-medium"
                            >
                                Número de guía
                            </label>
                            <Input
                                id="guia"
                                value={guiaEnvio}
                                onChange={(event) =>
                                    setGuiaEnvio(event.target.value)
                                }
                                placeholder="Número de guía"
                                className="font-mono tabular-nums"
                                required
                            />
                        </div>
                    </div>
                </div>

                <div
                    className={`rounded-lg border bg-white p-4 ${feedback === "correcto"
                            ? "border-green-500 bg-green-50"
                            : feedback === "error"
                                ? "border-red-500 bg-red-50"
                                : ""
                        }`}
                >
                    <h2 className="mb-3 font-semibold text-slate-900">
                        3. Escanear unidades
                    </h2>

                    <p className="mb-3 text-sm text-slate-600">
                        Escanea el número de serie o IMEI y presiona Enter.
                    </p>

                    <BarcodeScannerInput
                        onScan={manejarEscaneo}
                        disabled={
                            !turnoActivo ||
                            !pedidoSeleccionado ||
                            unidadesEscaneadas.length >=
                            (pedidoSeleccionado?.cantidad ?? 0) ||
                            enviando
                        }
                        placeholder="Escanea o escribe el número de serie o IMEI"
                    />

                    {!turnoActivo && (
                        <p className="mt-2 text-sm text-amber-700">
                            Primero debes activar el turno.
                        </p>
                    )}

                    <div className="mt-4">
                        <p className="mb-2 text-sm font-medium">
                            Unidades escaneadas: {unidadesEscaneadas.length}
                            {pedidoSeleccionado &&
                                ` de ${pedidoSeleccionado.cantidad}`}
                        </p>

                        {unidadesEscaneadas.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Todavía no has escaneado unidades.
                            </p>
                        ) : (
                            <ul className="space-y-2">
                                {unidadesEscaneadas.map((unidad) => (
                                    <li
                                        key={unidad.unidadId}
                                        className="flex items-center justify-between rounded-md border p-2"
                                    >
                                        <span className="font-mono tabular-nums text-sm">
                                            {unidad.codigo}
                                        </span>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="sm"
                                            onClick={() =>
                                                quitarUnidad(unidad.unidadId)
                                            }
                                        >
                                            Quitar
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                <Button
                    type="submit"
                    disabled={
                        !pedidoSeleccionado ||
                        !turnoActivo ||
                        enviando ||
                        unidadesEscaneadas.length !==
                        (pedidoSeleccionado?.cantidad ?? 0)
                    }
                    className="w-full sm:w-auto"
                >
                    {enviando ? "Procesando despacho..." : "Confirmar despacho"}
                </Button>
            </form>
        </div>
    );
}
