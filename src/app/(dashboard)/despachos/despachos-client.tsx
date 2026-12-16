"use client";

import type { EstadoPedido } from "@prisma/client";
import {
  CheckCircle2,
  PackageCheck,
  Truck,
  Volume2,
  Warehouse,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  confirmarDespachoAction,
  liberarUnidadDespachoAction,
  prepararPedidoDespachoAction,
  reservarUnidadDespachoAction,
} from "@/actions/despachos.actions";
import { EstadoPedidoBadge } from "@/components/badges";
import { BarcodeScannerInput } from "@/components/scanner/barcode-scanner-input";
import { EstadoVacio } from "@/components/shared/estado_vacio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface DespachoPedidoItem {
  id: string;
  codigo: string;
  estado: EstadoPedido;
  bodegaCodigo: string;
  bodegaNombre: string;
  clienteNombre: string;
  clienteTelefono: string | null;
  clienteDireccion: string;
  fechaInicioPreparacion: string | null;
  createdAt: string;
  detalles: {
    id: string;
    productoId: string;
    sku: string;
    nombre: string;
    requiereSerie: boolean;
    cantidad: number;
  }[];
  unidadesReservadas: {
    id: string;
    numeroSerie: string;
    productoId: string;
    sku: string;
  }[];
}

export default function DespachosClient({
  pedidos,
  bodegaAsignadaCodigo,
}: {
  pedidos: DespachoPedidoItem[];
  bodegaAsignadaCodigo: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pedidoSeleccionadoId, setPedidoSeleccionadoId] = useState("");
  const [transportista, setTransportista] = useState("");
  const [guiaEnvio, setGuiaEnvio] = useState("");

  const [audioActivo, setAudioActivo] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const scanLockRef = useRef(false);

  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState<"success" | "error" | null>(
    null
  );
  const [destello, setDestello] = useState<"ok" | "err" | null>(null);

  const pedidosPendientes = useMemo(
    () => pedidos.filter((p) => p.estado === "PENDIENTE_DESPACHO"),
    [pedidos]
  );
  const pedidosEnPreparacion = useMemo(
    () => pedidos.filter((p) => p.estado === "EN_PREPARACION"),
    [pedidos]
  );
  const pedidoActivo = useMemo(
    () =>
      pedidosEnPreparacion.find((p) => p.id === pedidoSeleccionadoId) ??
      pedidosEnPreparacion[0] ??
      null,
    [pedidosEnPreparacion, pedidoSeleccionadoId]
  );

  function reproducirTono(frecuencia: number, duracionSec: number, delaySec = 0) {
    const AudioContextClass =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = audioCtxRef.current ?? new AudioContextClass();
    audioCtxRef.current = ctx;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const startAt = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = frecuencia;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + duracionSec);
  }

  function activarAudio() {
    setAudioActivo(true);
    reproducirTono(880, 0.08);
    setMensaje("Alertas de audio activadas para Picking & Packing.");
    setTipoMensaje("success");
  }

  function feedbackExito(texto: string) {
    setMensaje(texto);
    setTipoMensaje("success");
    setDestello("ok");
    window.setTimeout(() => setDestello(null), 450);
    reproducirTono(880, 0.1);
  }

  function feedbackError(texto: string) {
    setMensaje(texto);
    setTipoMensaje("error");
    setDestello("err");
    window.setTimeout(() => setDestello(null), 500);
    reproducirTono(220, 0.12, 0);
    reproducirTono(220, 0.12, 0.16);
  }

  function handlePreparar(pedidoId: string) {
    startTransition(async () => {
      const res = await prepararPedidoDespachoAction({ pedidoId });
      if (!res.ok) {
        feedbackError(res.error);
        return;
      }
      setPedidoSeleccionadoId(res.data.id);
      feedbackExito(res.message ?? "Pedido en preparación.");
      router.refresh();
    });
  }

  function handleScanReserva(codigo: string) {
    const limpio = codigo.trim().toUpperCase();
    if (!limpio || !pedidoActivo || scanLockRef.current) return;

    scanLockRef.current = true;
    startTransition(async () => {
      try {
        const res = await reservarUnidadDespachoAction({
          pedidoId: pedidoActivo.id,
          codigo: limpio,
        });
        if (!res.ok) {
          feedbackError(res.error);
          return;
        }
        feedbackExito(
          res.message ?? `Unidad ${res.data.numeroSerie} reservada.`
        );
        router.refresh();
      } finally {
        scanLockRef.current = false;
      }
    });
  }

  function handleLiberar(unidadId: string) {
    if (!pedidoActivo) return;
    startTransition(async () => {
      const res = await liberarUnidadDespachoAction({
        pedidoId: pedidoActivo.id,
        unidadId,
      });
      if (!res.ok) {
        feedbackError(res.error);
        return;
      }
      feedbackExito(res.message ?? "Unidad liberada.");
      router.refresh();
    });
  }

  function handleConfirmarDespacho(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!pedidoActivo) return;

    startTransition(async () => {
      const res = await confirmarDespachoAction({
        pedidoId: pedidoActivo.id,
        transportista,
        guiaEnvio,
      });
      if (!res.ok) {
        feedbackError(res.error);
        return;
      }
      setPedidoSeleccionadoId("");
      setTransportista("");
      setGuiaEnvio("");
      feedbackExito(res.message ?? "Despacho confirmado.");
      router.refresh();
    });
  }

  const totalSerialesRequeridos = pedidoActivo
    ? pedidoActivo.detalles
        .filter((d) => d.requiereSerie)
        .reduce((sum, d) => sum + d.cantidad, 0)
    : 0;
  const serialesCompletos = pedidoActivo
    ? pedidoActivo.unidadesReservadas.length === totalSerialesRequeridos
    : false;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <Truck className="size-4 text-slate-700" />
            Picking & Packing por Escaneo
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Despachos
          </h1>
          <p className="text-sm text-slate-600">
            Prepara pedidos pendientes, asigna series en caja y confirma la salida al cliente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {bodegaAsignadaCodigo ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-800 tabular-nums">
              <Warehouse className="size-3.5" />
              Bodega {bodegaAsignadaCodigo}
            </span>
          ) : null}

          <Button
            type="button"
            variant={audioActivo ? "outline" : "default"}
            onClick={activarAudio}
            className={
              audioActivo
                ? "min-h-11 gap-2 border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                : "min-h-11 gap-2 bg-indigo-600 text-white hover:bg-indigo-700"
            }
          >
            <Volume2 className="size-4" />
            {audioActivo
              ? "Alertas de audio activas"
              : "Iniciar turno (Activar alertas de audio)"}
          </Button>
        </div>
      </div>

      {mensaje ? (
        <div
          role={tipoMensaje === "error" ? "alert" : "status"}
          aria-live={tipoMensaje === "error" ? "assertive" : "polite"}
          className={`rounded-lg border px-4 py-3 text-sm ${
            tipoMensaje === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-rose-300 bg-rose-50 text-rose-800"
          }`}
        >
          {mensaje}
        </div>
      ) : null}

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            1. Pedidos pendientes de despacho ({pedidosPendientes.length})
          </h2>
        </div>

        {pedidosPendientes.length === 0 ? (
          <EstadoVacio
            titulo="No hay pedidos pendientes de despacho"
            descripcion="Los nuevos pedidos asignados a tu bodega aparecerán aquí."
          />
        ) : (
          <div className="space-y-3">
            {pedidosPendientes.map((p) => (
              <div
                key={p.id}
                className="flex flex-col gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {p.codigo}
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {p.bodegaCodigo}
                    </span>
                    <EstadoPedidoBadge estado={p.estado} />
                  </div>
                  <p className="text-slate-800">
                    <strong>{p.clienteNombre}</strong> ·{" "}
                    {p.clienteTelefono || "Sin teléfono"} · {p.clienteDireccion}
                  </p>
                  <p className="font-mono text-xs text-slate-600 tabular-nums">
                    {p.detalles
                      .map((d) => `${d.sku} × ${d.cantidad}`)
                      .join(" | ")}
                  </p>
                </div>

                <Button
                  type="button"
                  disabled={isPending}
                  onClick={() => handlePreparar(p.id)}
                  className="min-h-11 shrink-0 bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Preparar pedido
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section
        className={`space-y-5 rounded-xl border p-5 transition-colors ${
          destello === "ok"
            ? "border-emerald-400 bg-emerald-50"
            : destello === "err"
              ? "border-rose-400 bg-rose-50"
              : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            2. Empaque y confirmación de despacho
          </h2>
          {pedidoActivo ? (
            <EstadoPedidoBadge estado={pedidoActivo.estado} />
          ) : null}
        </div>

        {pedidosEnPreparacion.length === 0 ? (
          <EstadoVacio
            titulo="Sin pedidos en preparación"
            descripcion="Presiona Preparar pedido en un pedido pendiente para iniciar el escaneo."
          />
        ) : (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="pedido-prep">Pedido en preparación</Label>
              <select
                id="pedido-prep"
                value={pedidoActivo?.id ?? ""}
                onChange={(e) => setPedidoSeleccionadoId(e.target.value)}
                className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
              >
                {pedidosEnPreparacion.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.codigo} — {p.clienteNombre} ({p.bodegaCodigo})
                  </option>
                ))}
              </select>
            </div>

            {pedidoActivo ? (
              <div className="space-y-5">
                <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-500">Destinatario</p>
                    <p className="font-medium text-slate-900">
                      {pedidoActivo.clienteNombre}
                    </p>
                    <p className="font-mono text-xs text-slate-600 tabular-nums">
                      {pedidoActivo.clienteTelefono ?? "Sin teléfono"}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-500">Dirección de envío</p>
                    <p className="text-slate-900">
                      {pedidoActivo.clienteDireccion}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Ítems del pedido
                  </p>
                  <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                    {pedidoActivo.detalles.map((d) => {
                      const reservadas = pedidoActivo.unidadesReservadas.filter(
                        (u) => u.productoId === d.productoId
                      ).length;

                      return (
                        <div
                          key={d.id}
                          className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
                        >
                          <div>
                            <p className="font-medium text-slate-900">
                              <span className="font-mono">{d.sku}</span> —{" "}
                              {d.nombre}
                            </p>
                            <p className="text-xs text-slate-500">
                              {d.requiereSerie
                                ? "Serializado (requiere escaneo)"
                                : "Accesorio (reservado automáticamente)"}
                            </p>
                          </div>
                          <div className="font-mono text-xs font-semibold tabular-nums">
                            {d.requiereSerie ? (
                              <span
                                className={
                                  reservadas === d.cantidad
                                    ? "text-emerald-700"
                                    : "text-amber-700"
                                }
                              >
                                {reservadas} / {d.cantidad} escaneadas
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-700">
                                <CheckCircle2 className="size-3.5" />
                                {d.cantidad} uds reservadas
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {totalSerialesRequeridos > 0 ? (
                  <div className="space-y-3">
                    <Label>
                      Escanear series o IMEI para reservar (
                      {pedidoActivo.unidadesReservadas.length}/
                      {totalSerialesRequeridos})
                    </Label>
                    <BarcodeScannerInput
                      onScan={handleScanReserva}
                      disabled={isPending || serialesCompletos}
                      placeholder="Escanea el número de serie o IMEI y presiona Enter..."
                    />

                    {pedidoActivo.unidadesReservadas.length > 0 ? (
                      <ul className="space-y-2">
                        {pedidoActivo.unidadesReservadas.map((u) => (
                          <li
                            key={u.id}
                            className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                          >
                            <span className="font-mono text-slate-900 tabular-nums">
                              {u.numeroSerie}{" "}
                              <span className="text-xs text-slate-500">
                                ({u.sku})
                              </span>
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleLiberar(u.id)}
                              className="border-rose-200 text-rose-700 hover:bg-rose-50"
                            >
                              Quitar
                            </Button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}

                <form
                  onSubmit={handleConfirmarDespacho}
                  className="space-y-4 border-t border-slate-200 pt-4"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="desp-transp">Transportista *</Label>
                      <Input
                        id="desp-transp"
                        required
                        disabled={isPending}
                        value={transportista}
                        onChange={(e) => setTransportista(e.target.value)}
                        placeholder="Servientrega / Tramaco / Propio"
                        className="min-h-11"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="desp-guia">Número de guía *</Label>
                      <Input
                        id="desp-guia"
                        required
                        disabled={isPending}
                        value={guiaEnvio}
                        onChange={(e) => setGuiaEnvio(e.target.value)}
                        placeholder="GUIA-2026-0001"
                        className="min-h-11 font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={isPending || !serialesCompletos}
                      className="min-h-11 gap-2 bg-emerald-600 px-5 text-white hover:bg-emerald-700"
                    >
                      <PackageCheck className="size-4" />
                      {isPending ? "Despachando..." : "Confirmar despacho"}
                    </Button>
                  </div>
                </form>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
