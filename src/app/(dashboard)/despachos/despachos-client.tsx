"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { BarcodeScannerInput } from "@/components/scanner/barcode-scanner-input";
import { EstadoCarga } from "@/components/shared/estado_carga";
import { EstadoChip } from "@/components/shared/estado_chip";
import { EstadoError } from "@/components/shared/estado_error";
import { EstadoVacio } from "@/components/shared/estado_vacio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  liberarUnidadDePedido,
  reservarUnidadParaPedido,
} from "@/lib/services/inventario.service";
import {
  confirmarDespachoPedido,
  obtenerPedidosDespacho,
  prepararPedidoParaDespacho,
} from "@/lib/services/pedidos.service";
import type { PedidoDespacho, ResumenDespacho } from "@/types/pedido";

function formatoFechaHora(fechaIso: string): string {
  return new Intl.DateTimeFormat("es-EC", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(fechaIso));
}

export default function DespachosClient() {
  const [pedidos, setPedidos] = useState<PedidoDespacho[]>([]);
  const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState("");
  const [transportista, setTransportista] = useState("");
  const [guiaEnvio, setGuiaEnvio] = useState("");
  const [cantidadAccesorios, setCantidadAccesorios] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState<"error" | "exito">("error");
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [intento, setIntento] = useState(0);
  const [preparandoId, setPreparandoId] = useState<string | null>(null);
  const [quitandoSerie, setQuitandoSerie] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [turnoActivo, setTurnoActivo] = useState(false);
  const [feedback, setFeedback] = useState<"correcto" | "error" | "">("");
  const [resumenDespacho, setResumenDespacho] =
    useState<ResumenDespacho | null>(null);

  const audioRef = useRef<AudioContext | null>(null);
  const preparandoRef = useRef<Set<string>>(new Set());
  const escaneandoRef = useRef<Set<string>>(new Set());
  const quitandoRef = useRef<Set<string>>(new Set());
  const enviandoRef = useRef(false);

  const cargarPedidos = useCallback(async (mostrarCarga = true) => {
    try {
      if (mostrarCarga) {
        setCargando(true);
      }
      setErrorCarga("");
      const resultado = await obtenerPedidosDespacho();
      setPedidos(resultado);
    } catch (error) {
      const texto =
        error instanceof Error
          ? error.message
          : "No se pudieron cargar los pedidos.";
      setErrorCarga(texto);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargarPedidos(true);
  }, [cargarPedidos, intento]);

  const pedidosPendientes = pedidos.filter(
    (pedido) => pedido.estado === "PENDIENTE_DESPACHO"
  );
  const pedidosEnPreparacion = pedidos.filter(
    (pedido) => pedido.estado === "EN_PREPARACION"
  );
  const pedidoSeleccionado = pedidosEnPreparacion.find(
    (pedido) => pedido.id === pedidoSeleccionadoId
  );

  function seleccionarPedido(pedidoId: string) {
    setPedidoSeleccionadoId(pedidoId);
    setTransportista("");
    setGuiaEnvio("");
    setMensaje("");

    const encontrado = pedidos.find((item) => item.id === pedidoId);
    if (encontrado && !encontrado.requiereSerie) {
      setCantidadAccesorios(String(encontrado.cantidad));
    } else {
      setCantidadAccesorios("");
    }
  }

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
      setMensaje("Turno activo. Ya puedes escanear unidades.");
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

  async function manejarPrepararPedido(pedidoId: string) {
    if (preparandoRef.current.has(pedidoId) || enviandoRef.current) {
      return;
    }

    preparandoRef.current.add(pedidoId);
    setPreparandoId(pedidoId);
    setMensaje("");

    try {
      const actualizado = await prepararPedidoParaDespacho(pedidoId);
      setResumenDespacho(null);
      await cargarPedidos(false);

      setPedidoSeleccionadoId(actualizado.id);
      setTransportista("");
      setGuiaEnvio("");
      setCantidadAccesorios(
        actualizado.requiereSerie ? "" : String(actualizado.cantidad)
      );
      setMensaje(
        `Pedido ${actualizado.codigo} en preparación. Listo para empaque.`
      );
      setTipoMensaje("exito");
    } catch (error) {
      setMensaje(
        error instanceof Error
          ? error.message
          : "No se pudo iniciar la preparación del pedido."
      );
      setTipoMensaje("error");
      await cargarPedidos(false);
    } finally {
      preparandoRef.current.delete(pedidoId);
      setPreparandoId(null);
    }
  }

  async function manejarEscaneo(codigoBruto: string) {
    const codigo = codigoBruto.trim().toUpperCase();
    if (!codigo) return;

    if (!pedidoSeleccionado) {
      setMensaje("Primero selecciona un pedido en preparación.");
      setTipoMensaje("error");
      reproducirSonido("error");
      mostrarFeedback("error");
      return;
    }

    if (!pedidoSeleccionado.requiereSerie) {
      setMensaje("Este pedido es de accesorios y no requiere escaneo de series.");
      setTipoMensaje("error");
      reproducirSonido("error");
      mostrarFeedback("error");
      return;
    }

    if (
      pedidoSeleccionado.seriesReservadas.length >= pedidoSeleccionado.cantidad
    ) {
      setMensaje("Ya escaneaste todas las unidades de este pedido.");
      setTipoMensaje("error");
      reproducirSonido("error");
      mostrarFeedback("error");
      return;
    }

    if (escaneandoRef.current.has(codigo)) {
      return;
    }

    escaneandoRef.current.add(codigo);

    try {
      const unidadReservada = await reservarUnidadParaPedido(
        codigo,
        pedidoSeleccionado.id
      );

      await cargarPedidos(false);

      const totalActual = pedidoSeleccionado.seriesReservadas.length + 1;
      setMensaje(
        `Unidad reservada: ${unidadReservada.numeroSerie} (${totalActual} de ${pedidoSeleccionado.cantidad}).`
      );
      setTipoMensaje("exito");
      reproducirSonido("correcto");
      mostrarFeedback("correcto");
    } catch (error) {
      setMensaje(
        error instanceof Error
          ? error.message
          : "No se pudo validar y reservar la unidad."
      );
      setTipoMensaje("error");
      reproducirSonido("error");
      mostrarFeedback("error");
      await cargarPedidos(false);
    } finally {
      escaneandoRef.current.delete(codigo);
    }
  }

  async function quitarSerie(serie: string) {
    if (!pedidoSeleccionado || quitandoRef.current.has(serie) || enviandoRef.current) {
      return;
    }

    quitandoRef.current.add(serie);
    setQuitandoSerie(serie);
    setMensaje("");

    try {
      const unidadLiberada = await liberarUnidadDePedido(
        serie,
        pedidoSeleccionado.id
      );
      await cargarPedidos(false);
      setMensaje(
        `Unidad ${unidadLiberada.numeroSerie} liberada y devuelta a DISPONIBLE.`
      );
      setTipoMensaje("exito");
    } catch (error) {
      setMensaje(
        error instanceof Error
          ? error.message
          : "No se pudo liberar la unidad."
      );
      setTipoMensaje("error");
      await cargarPedidos(false);
    } finally {
      quitandoRef.current.delete(serie);
      setQuitandoSerie(null);
    }
  }

  async function manejarDespacho(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (enviandoRef.current) {
      return;
    }

    if (!pedidoSeleccionado) {
      setMensaje("Selecciona un pedido en preparación para continuar.");
      setTipoMensaje("error");
      return;
    }

    const transportistaLimpio = transportista.trim();
    const guiaLimpia = guiaEnvio.trim();

    if (!transportistaLimpio) {
      setMensaje("Ingresa el nombre del transportista.");
      setTipoMensaje("error");
      return;
    }

    if (!guiaLimpia) {
      setMensaje("Ingresa el número de guía.");
      setTipoMensaje("error");
      return;
    }

    let cantidadNumero: number | undefined;

    if (pedidoSeleccionado.requiereSerie) {
      if (
        pedidoSeleccionado.seriesReservadas.length !==
        pedidoSeleccionado.cantidad
      ) {
        setMensaje(
          `Debes escanear exactamente ${pedidoSeleccionado.cantidad} unidad(es).`
        );
        setTipoMensaje("error");
        return;
      }
    } else {
      const parsed = Number(cantidadAccesorios);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        setMensaje("Ingresa una cantidad válida mayor que cero.");
        setTipoMensaje("error");
        return;
      }

      const stockTotal =
        (pedidoSeleccionado.stockDisponibleBodega ?? 0) +
        (pedidoSeleccionado.stockReservadoBodega ?? 0);
      if (parsed > stockTotal) {
        setMensaje(
          `La cantidad ingresada (${parsed}) supera el stock disponible en bodega (${stockTotal}).`
        );
        setTipoMensaje("error");
        return;
      }

      if (parsed !== pedidoSeleccionado.cantidad) {
        setMensaje(
          `La cantidad a despachar (${parsed}) debe coincidir con la cantidad solicitada (${pedidoSeleccionado.cantidad}).`
        );
        setTipoMensaje("error");
        return;
      }

      cantidadNumero = parsed;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setMensaje("");

    try {
      const resumen = await confirmarDespachoPedido({
        pedidoId: pedidoSeleccionado.id,
        transportista: transportistaLimpio,
        guia: guiaLimpia,
        series: pedidoSeleccionado.requiereSerie
          ? pedidoSeleccionado.seriesReservadas
          : undefined,
        cantidadAccesorios: cantidadNumero,
      });

      setResumenDespacho(resumen);
      setPedidoSeleccionadoId("");
      setTransportista("");
      setGuiaEnvio("");
      setCantidadAccesorios("");

      await cargarPedidos(false);

      setMensaje(`Pedido ${resumen.pedidoCodigo} despachado correctamente.`);
      setTipoMensaje("exito");
    } catch (error) {
      setMensaje(
        error instanceof Error
          ? error.message
          : "No se pudo completar el despacho."
      );
      setTipoMensaje("error");
      await cargarPedidos(false);
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  if (cargando) {
    return <EstadoCarga mensaje="Cargando pedidos para despacho..." />;
  }

  if (errorCarga) {
    return (
      <EstadoError
        mensaje={errorCarga}
        onReintentar={() => setIntento((actual) => actual + 1)}
      />
    );
  }

  const stockAccesorioTotal = pedidoSeleccionado
    ? (pedidoSeleccionado.stockDisponibleBodega ?? 0) +
      (pedidoSeleccionado.stockReservadoBodega ?? 0)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Despachos</h1>
        <p className="text-sm text-slate-600">
          Prepara pedidos pendientes, reserva unidades por escaneo y confirma el
          despacho.
        </p>
      </div>

      {mensaje && (
        <div
          role="alert"
          className={`rounded-md border p-3 text-sm ${
            tipoMensaje === "error"
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-emerald-300 bg-emerald-50 text-emerald-800"
          }`}
        >
          {mensaje}
        </div>
      )}

      {resumenDespacho && (
        <section
          aria-label="Resumen del despacho"
          className="space-y-4 rounded-lg border border-emerald-300 bg-emerald-50 p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-emerald-950">
                Despacho confirmado
              </h2>
              <p className="text-sm text-emerald-800">
                Resumen operativo de la salida registrada.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              className="min-h-11 bg-white"
              onClick={() => setResumenDespacho(null)}
            >
              Cerrar resumen
            </Button>
          </div>

          <div className="grid gap-3 rounded-md border border-emerald-200 bg-white p-4 text-sm sm:grid-cols-2">
            <p>
              <strong>Pedido:</strong>{" "}
              <span className="font-mono tabular-nums">
                {resumenDespacho.pedidoCodigo}
              </span>
            </p>
            <p>
              <strong>Fecha de despacho:</strong>{" "}
              {formatoFechaHora(resumenDespacho.fechaDespacho)}
            </p>
            <p>
              <strong>Transportista:</strong> {resumenDespacho.transportista}
            </p>
            <p>
              <strong>Número de guía:</strong>{" "}
              <span className="font-mono tabular-nums">
                {resumenDespacho.guiaEnvio}
              </span>
            </p>
            <p className="sm:col-span-2">
              <strong>Producto:</strong> {resumenDespacho.productoNombre} (
              <span className="font-mono tabular-nums">
                {resumenDespacho.productoSku}
              </span>
              )
            </p>
          </div>

          {resumenDespacho.requiereSerie ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-emerald-950">
                Series despachadas ({resumenDespacho.series.length}):
              </p>
              <ul className="flex flex-wrap gap-2">
                {resumenDespacho.series.map((serie) => (
                  <li
                    key={serie}
                    className="rounded-md border border-emerald-300 bg-white px-3 py-1.5 font-mono text-sm text-slate-900 tabular-nums"
                  >
                    {serie}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm font-medium text-emerald-950">
              Cantidad de accesorios despachada:{" "}
              <span className="tabular-nums">{resumenDespacho.cantidad}</span>
            </p>
          )}
        </section>
      )}

      <div className="rounded-lg border bg-white p-4">
        <h2 className="mb-2 font-semibold text-slate-900">
          Activación del turno
        </h2>
        <p className="mb-3 text-sm text-slate-600">
          Activa las alertas de audio antes de comenzar a escanear series.
        </p>

        <Button
          type="button"
          className="min-h-11"
          onClick={activarTurno}
          disabled={turnoActivo}
        >
          {turnoActivo
            ? "Turno activo"
            : "Iniciar turno (Activar alertas de audio)"}
        </Button>
      </div>

      <section className="space-y-4 rounded-lg border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-slate-900">
              1. Pedidos pendientes de despacho
            </h2>
            <p className="text-sm text-slate-600">
              Inicia la preparación directamente desde Despachos.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 tabular-nums">
            {pedidosPendientes.length} pendiente(s)
          </span>
        </div>

        {pedidosPendientes.length === 0 ? (
          <EstadoVacio
            titulo="No hay pedidos pendientes de despacho"
            descripcion="Cuando se registren pedidos pendientes en tu bodega, aparecerán aquí."
          />
        ) : (
          <div className="space-y-3">
            {pedidosPendientes.map((pedido) => {
              const preparandoEste = preparandoId === pedido.id;

              return (
                <div
                  key={pedido.id}
                  className="flex flex-col gap-4 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {pedido.codigo}
                      </span>
                      <EstadoChip estado={pedido.estado} />
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                        {pedido.requiereSerie
                          ? "Serializado"
                          : "Accesorio sin serie"}
                      </span>
                    </div>

                    <p className="font-medium text-slate-900">
                      {pedido.productoNombre} ·{" "}
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        {pedido.productoSku}
                      </span>{" "}
                      · Cantidad:{" "}
                      <span className="tabular-nums">{pedido.cantidad}</span>
                    </p>

                    <p className="text-slate-600">
                      Cliente: <strong>{pedido.clienteNombre}</strong> · Tel:{" "}
                      <span className="tabular-nums">
                        {pedido.clienteTelefono || "Sin teléfono"}
                      </span>{" "}
                      · Ciudad: {pedido.clienteCiudad}
                    </p>
                  </div>

                  <Button
                    type="button"
                    className="min-h-11 shrink-0"
                    disabled={preparandoId !== null || enviando}
                    onClick={() => void manejarPrepararPedido(pedido.id)}
                  >
                    {preparandoEste ? "Preparando..." : "Preparar"}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <form onSubmit={manejarDespacho} className="space-y-6">
        <div className="rounded-lg border bg-white p-4">
          <h2 className="mb-3 font-semibold text-slate-900">
            2. Seleccionar pedido en preparación
          </h2>

          {pedidosEnPreparacion.length === 0 ? (
            <EstadoVacio
              titulo="No hay pedidos en preparación"
              descripcion="Presiona Preparar en un pedido pendiente para comenzar el empaque."
            />
          ) : (
            <>
              <label
                htmlFor="pedido"
                className="mb-2 block text-sm font-medium"
              >
                Pedido en preparación
              </label>

              <select
                id="pedido"
                value={pedidoSeleccionadoId}
                onChange={(event) => seleccionarPedido(event.target.value)}
                className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Selecciona un pedido</option>
                {pedidosEnPreparacion.map((pedido) => (
                  <option key={pedido.id} value={pedido.id}>
                    {pedido.codigo} - {pedido.productoNombre} ({pedido.cantidad}{" "}
                    u.)
                  </option>
                ))}
              </select>
            </>
          )}

          {pedidoSeleccionado && (
            <div className="mt-4 space-y-2 rounded-md bg-slate-50 p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2 pb-1">
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {pedidoSeleccionado.codigo}
                </span>
                <EstadoChip estado={pedidoSeleccionado.estado} />
              </div>
              <p>
                <strong>Cliente:</strong> {pedidoSeleccionado.clienteNombre}
              </p>
              <p>
                <strong>Teléfono:</strong>{" "}
                <span className="tabular-nums">
                  {pedidoSeleccionado.clienteTelefono || "Sin teléfono"}
                </span>
              </p>
              <p>
                <strong>Ciudad:</strong> {pedidoSeleccionado.clienteCiudad}
              </p>
              <p>
                <strong>Producto:</strong> {pedidoSeleccionado.productoNombre}
              </p>
              <p>
                <strong>SKU:</strong>{" "}
                <span className="font-mono tabular-nums">
                  {pedidoSeleccionado.productoSku}
                </span>
              </p>
              <p>
                <strong>Cantidad requerida:</strong>{" "}
                <span className="tabular-nums">
                  {pedidoSeleccionado.cantidad}
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="rounded-lg border bg-white p-4">
          <h2 className="mb-3 font-semibold text-slate-900">
            3. Datos del envío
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
                onChange={(event) => setTransportista(event.target.value)}
                placeholder="Nombre del transportista"
                className="min-h-11"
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
                onChange={(event) => setGuiaEnvio(event.target.value)}
                placeholder="Número de guía"
                className="min-h-11 font-mono tabular-nums"
                required
              />
            </div>
          </div>
        </div>

        <div
          className={`rounded-lg border bg-white p-4 ${
            feedback === "correcto"
              ? "border-emerald-500 bg-emerald-50"
              : feedback === "error"
                ? "border-rose-500 bg-rose-50"
                : ""
          }`}
        >
          {!pedidoSeleccionado || pedidoSeleccionado.requiereSerie ? (
            <>
              <h2 className="mb-3 font-semibold text-slate-900">
                4. Escanear y reservar unidades
              </h2>

              <p className="mb-3 text-sm text-slate-600">
                Escanea el número de serie o IMEI y presiona Enter. Cada lectura
                reserva la unidad para este pedido.
              </p>

              <BarcodeScannerInput
                onScan={manejarEscaneo}
                disabled={
                  !turnoActivo ||
                  !pedidoSeleccionado ||
                  pedidoSeleccionado.seriesReservadas.length >=
                    pedidoSeleccionado.cantidad ||
                  enviando
                }
                placeholder="Escanea o escribe el número de serie o IMEI"
              />

              {!turnoActivo && (
                <p className="mt-2 text-sm text-amber-700">
                  Primero debes activar el turno para escanear.
                </p>
              )}

              <div className="mt-4">
                <p className="mb-2 text-sm font-medium">
                  Unidades reservadas:{" "}
                  <span className="tabular-nums">
                    {pedidoSeleccionado?.seriesReservadas.length ?? 0}
                  </span>
                  {pedidoSeleccionado && (
                    <>
                      {" "}
                      de{" "}
                      <span className="tabular-nums">
                        {pedidoSeleccionado.cantidad}
                      </span>
                    </>
                  )}
                </p>

                {!pedidoSeleccionado ||
                pedidoSeleccionado.seriesReservadas.length === 0 ? (
                  <EstadoVacio
                    titulo="Sin series reservadas"
                    descripcion="Escanea las unidades físicas correspondientes a este pedido."
                  />
                ) : (
                  <ul className="space-y-2">
                    {pedidoSeleccionado.seriesReservadas.map((serie) => (
                      <li
                        key={serie}
                        className="flex items-center justify-between gap-3 rounded-md border p-2.5"
                      >
                        <span className="font-mono text-sm tabular-nums">
                          {serie}
                        </span>
                        <Button
                          type="button"
                          variant="destructive"
                          className="min-h-11"
                          disabled={quitandoSerie !== null || enviando}
                          onClick={() => void quitarSerie(serie)}
                        >
                          {quitandoSerie === serie ? "Liberando..." : "Quitar"}
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : (
            <>
              <h2 className="mb-3 font-semibold text-slate-900">
                4. Cantidad de accesorios a despachar
              </h2>

              <p className="mb-3 text-sm text-slate-600">
                Este producto no requiere número de serie. Verifica el stock de
                la bodega e ingresa la cantidad a despachar.
              </p>

              <div className="mb-4 rounded-md bg-slate-50 p-3 text-sm text-slate-700">
                <p>
                  <strong>Stock en bodega:</strong>{" "}
                  <span className="tabular-nums">{stockAccesorioTotal}</span>{" "}
                  unidades (disponible:{" "}
                  <span className="tabular-nums">
                    {pedidoSeleccionado.stockDisponibleBodega ?? 0}
                  </span>
                  , reservado para pedidos:{" "}
                  <span className="tabular-nums">
                    {pedidoSeleccionado.stockReservadoBodega ?? 0}
                  </span>
                  )
                </p>
              </div>

              <div className="max-w-xs space-y-2">
                <label
                  htmlFor="cantidadAccesorios"
                  className="block text-sm font-medium"
                >
                  Cantidad a despachar
                </label>
                <Input
                  id="cantidadAccesorios"
                  type="number"
                  min={1}
                  max={stockAccesorioTotal}
                  step={1}
                  value={cantidadAccesorios}
                  onChange={(event) =>
                    setCantidadAccesorios(event.target.value)
                  }
                  className="min-h-11 tabular-nums"
                  disabled={enviando}
                  required
                />
              </div>
            </>
          )}
        </div>

        <Button
          type="submit"
          disabled={
            !pedidoSeleccionado ||
            enviando ||
            (pedidoSeleccionado.requiereSerie
              ? !turnoActivo ||
                pedidoSeleccionado.seriesReservadas.length !==
                  pedidoSeleccionado.cantidad
              : !cantidadAccesorios)
          }
          className="min-h-11 w-full sm:w-auto"
        >
          {enviando ? "Procesando despacho..." : "Confirmar despacho"}
        </Button>
      </form>
    </div>
  );
}
