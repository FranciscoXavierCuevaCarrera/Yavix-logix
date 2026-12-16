"use client";

import type { EstadoOrdenCompra } from "@prisma/client";
import { CheckCircle2, PackageCheck, Volume2, Warehouse } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  recibirAccesorioAction,
  recibirUnidadSerializadaAction,
} from "@/actions/recepcion.actions";
import { EstadoOrdenCompraBadge } from "@/components/badges";
import { BarcodeScannerInput } from "@/components/scanner/barcode-scanner-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface RecepcionDetalleItem {
  id: string;
  productoId: string;
  sku: string;
  nombre: string;
  marca: string;
  requiereSerie: boolean;
  cantidadOrdenada: number;
  cantidadRecibida: number;
}

export interface RecepcionOrdenData {
  id: string;
  codigo: string;
  estado: EstadoOrdenCompra;
  proveedorNombre: string;
  bodegaCodigo: string;
  bodegaNombre: string;
  ubicaciones: { id: string; codigo: string }[];
  detalles: RecepcionDetalleItem[];
}

interface LecturaSesion {
  id: string;
  codigo: string;
  sku: string;
  producto: string;
  ordenCodigo: string;
  tipo: "SERIAL" | "ACCESORIO";
  cantidad: number;
  hora: string;
}

interface RecepcionClientProps {
  ordenes: RecepcionOrdenData[];
  bodegaAsignadaCodigo: string | null;
}

export default function RecepcionClient({
  ordenes,
  bodegaAsignadaCodigo,
}: RecepcionClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [ordenId, setOrdenId] = useState<string>("");
  const [detalleIdSeleccionado, setDetalleIdSeleccionado] = useState<string>("");
  const [ubicacionId, setUbicacionId] = useState<string>("");
  const [imei1, setImei1] = useState<string>("");
  const [imei2, setImei2] = useState<string>("");
  const [cantidadAccesorio, setCantidadAccesorio] = useState<string>("1");

  const [audioActivo, setAudioActivo] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const scanLockRef = useRef(false);

  const [lecturas, setLecturas] = useState<LecturaSesion[]>([]);
  const [mensaje, setMensaje] = useState<string>("");
  const [tipoMensaje, setTipoMensaje] = useState<"success" | "error" | null>(
    null
  );
  const [destello, setDestello] = useState<"ok" | "err" | null>(null);

  const ordenSeleccionada = useMemo(
    () => ordenes.find((o) => o.id === ordenId) ?? null,
    [ordenes, ordenId]
  );

  const lineasPendientes = useMemo(
    () =>
      ordenSeleccionada
        ? ordenSeleccionada.detalles.filter(
            (d) => d.cantidadRecibida < d.cantidadOrdenada
          )
        : [],
    [ordenSeleccionada]
  );

  const lineaActiva = useMemo(() => {
    if (!ordenSeleccionada) return null;
    const elegida = lineasPendientes.find(
      (d) => d.id === detalleIdSeleccionado
    );
    return elegida ?? lineasPendientes[0] ?? null;
  }, [ordenSeleccionada, lineasPendientes, detalleIdSeleccionado]);

  function activarAudio() {
    const AudioContextClass =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioContextClass) {
      setAudioActivo(true);
      return;
    }

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContextClass();
    }
    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume();
    }
    setAudioActivo(true);
    reproducirTono(880, 0.08);
  }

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

  function feedbackExito(texto: string) {
    setTipoMensaje("success");
    setMensaje(texto);
    setDestello("ok");
    window.setTimeout(() => setDestello(null), 450);
    reproducirTono(880, 0.1);
  }

  function feedbackError(texto: string) {
    setTipoMensaje("error");
    setMensaje(texto);
    setDestello("err");
    window.setTimeout(() => setDestello(null), 500);
    reproducirTono(220, 0.12, 0);
    reproducirTono(220, 0.12, 0.16);
  }

  function handleSeleccionOrden(nextOrdenId: string) {
    setOrdenId(nextOrdenId);
    setDetalleIdSeleccionado("");
    setUbicacionId("");
    setImei1("");
    setImei2("");
    setCantidadAccesorio("1");
    setMensaje("");
    setTipoMensaje(null);
  }

  function handleScanSerial(codigo: string) {
    const serie = codigo.trim().toUpperCase();
    if (!serie || !ordenSeleccionada || !lineaActiva || scanLockRef.current) {
      return;
    }

    scanLockRef.current = true;
    startTransition(async () => {
      try {
        const res = await recibirUnidadSerializadaAction({
          ordenCompraId: ordenSeleccionada.id,
          detalleOrdenCompraId: lineaActiva.id,
          numeroSerie: serie,
          imei1: imei1.trim() || undefined,
          imei2: imei2.trim() || undefined,
          ubicacionId: ubicacionId || undefined,
        });

        if (!res.ok) {
          feedbackError(res.error);
          return;
        }

        setImei1("");
        setImei2("");
        setLecturas((prev) => [
          {
            id: crypto.randomUUID(),
            codigo: res.data.numeroSerie,
            sku: res.data.sku,
            producto: lineaActiva.nombre,
            ordenCodigo: ordenSeleccionada.codigo,
            tipo: "SERIAL",
            cantidad: 1,
            hora: new Date().toLocaleTimeString("es-EC"),
          },
          ...prev,
        ]);
        feedbackExito(res.message ?? `Serie ${res.data.numeroSerie} registrada.`);
        router.refresh();
      } finally {
        scanLockRef.current = false;
      }
    });
  }

  function handleRecibirAccesorio(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ordenSeleccionada || !lineaActiva) return;

    startTransition(async () => {
      const res = await recibirAccesorioAction({
        ordenCompraId: ordenSeleccionada.id,
        detalleOrdenCompraId: lineaActiva.id,
        cantidad: Number(cantidadAccesorio),
      });

      if (!res.ok) {
        feedbackError(res.error);
        return;
      }

      setCantidadAccesorio("1");
      setLecturas((prev) => [
        {
          id: crypto.randomUUID(),
          codigo: `${res.data.cantidad} uds`,
          sku: res.data.sku,
          producto: lineaActiva.nombre,
          ordenCodigo: ordenSeleccionada.codigo,
          tipo: "ACCESORIO",
          cantidad: res.data.cantidad,
          hora: new Date().toLocaleTimeString("es-EC"),
        },
        ...prev,
      ]);
      feedbackExito(res.message ?? "Recepción de accesorio registrada.");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <PackageCheck className="size-4 text-slate-700" />
            Ingreso Físico por Escáner (Zero-Mouse)
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Recepción de Mercancía
          </h1>
          <p className="text-sm text-slate-600">
            Recepción atómica de unidades serializadas y accesorios contra órdenes de compra aprobadas.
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

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            1. Seleccionar Orden de Compra (APROBADA / PARCIAL)
          </h2>
          {ordenSeleccionada ? (
            <EstadoOrdenCompraBadge estado={ordenSeleccionada.estado} />
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="orden">Orden de compra</Label>
          <select
            id="orden"
            value={ordenId}
            disabled={isPending}
            onChange={(e) => handleSeleccionOrden(e.target.value)}
            className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
          >
            <option value="">Selecciona una orden aprobada o parcial</option>
            {ordenes.map((oc) => (
              <option key={oc.id} value={oc.id}>
                {oc.codigo} — {oc.bodegaCodigo} ({oc.bodegaNombre}) · {oc.proveedorNombre} [{oc.estado}]
              </option>
            ))}
          </select>

          {ordenes.length === 0 ? (
            <p className="text-sm text-slate-500">
              No hay órdenes de compra aprobadas o parciales pendientes de recepción
              {bodegaAsignadaCodigo ? ` para la bodega ${bodegaAsignadaCodigo}` : ""}.
            </p>
          ) : null}
        </div>

        {ordenSeleccionada ? (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3">SKU</th>
                  <th className="p-3">Producto</th>
                  <th className="p-3">Control</th>
                  <th className="p-3 text-right">Ordenadas</th>
                  <th className="p-3 text-right">Recibidas</th>
                  <th className="p-3 text-right">Pendientes</th>
                  <th className="p-3 text-right">Línea activa</th>
                </tr>
              </thead>
              <tbody>
                {ordenSeleccionada.detalles.map((linea) => {
                  const pendientes = Math.max(
                    0,
                    linea.cantidadOrdenada - linea.cantidadRecibida
                  );
                  const esActiva = lineaActiva?.id === linea.id;

                  return (
                    <tr
                      key={linea.id}
                      className={`border-t ${
                        esActiva ? "bg-indigo-50/60" : "bg-white"
                      }`}
                    >
                      <td className="p-3 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {linea.sku}
                      </td>
                      <td className="p-3">
                        <p className="font-medium text-slate-900">
                          {linea.nombre}
                        </p>
                        <p className="text-xs text-slate-500">{linea.marca}</p>
                      </td>
                      <td className="p-3 text-xs text-slate-700">
                        {linea.requiereSerie ? "Serializado" : "Accesorio"}
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums">
                        {linea.cantidadOrdenada}
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums">
                        {linea.cantidadRecibida}
                      </td>
                      <td className="p-3 text-right font-mono font-semibold tabular-nums">
                        {pendientes}
                      </td>
                      <td className="p-3 text-right">
                        {pendientes === 0 ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="size-3.5" />
                            Completa
                          </span>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant={esActiva ? "default" : "outline"}
                            onClick={() => setDetalleIdSeleccionado(linea.id)}
                          >
                            {esActiva ? "Seleccionada" : "Recibir esta"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section
        className={`space-y-4 rounded-xl border p-6 shadow-xs transition-colors ${
          destello === "ok"
            ? "border-emerald-400 bg-emerald-50"
            : destello === "err"
              ? "border-rose-400 bg-rose-50"
              : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            2. Registro físico de recepción
          </h2>
          {lineaActiva ? (
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 tabular-nums">
              {lineaActiva.sku} · Pendientes:{" "}
              {lineaActiva.cantidadOrdenada - lineaActiva.cantidadRecibida}
            </span>
          ) : null}
        </div>

        {!ordenSeleccionada ? (
          <p className="text-sm text-amber-700">
            Selecciona primero una orden de compra para habilitar el escáner.
          </p>
        ) : !lineaActiva ? (
          <p className="text-sm text-emerald-700">
            Esta orden ya no tiene unidades pendientes por recibir.
          </p>
        ) : lineaActiva.requiereSerie ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="ubicacionId">Ubicación en bodega (opcional)</Label>
                <select
                  id="ubicacionId"
                  disabled={isPending}
                  value={ubicacionId}
                  onChange={(e) => setUbicacionId(e.target.value)}
                  className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums"
                >
                  <option value="">Sin ubicación específica</option>
                  {ordenSeleccionada.ubicaciones.map((ub) => (
                    <option key={ub.id} value={ub.id}>
                      {ub.codigo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="imei1">IMEI 1 (opcional)</Label>
                <Input
                  id="imei1"
                  disabled={isPending}
                  value={imei1}
                  onChange={(e) => setImei1(e.target.value.toUpperCase())}
                  placeholder="Opcional para celulares"
                  className="min-h-11 bg-white font-mono uppercase tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="imei2">IMEI 2 (opcional)</Label>
                <Input
                  id="imei2"
                  disabled={isPending}
                  value={imei2}
                  onChange={(e) => setImei2(e.target.value.toUpperCase())}
                  placeholder="Opcional Dual-SIM"
                  className="min-h-11 bg-white font-mono uppercase tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Escanear número de serie</Label>
              <BarcodeScannerInput
                onScan={handleScanSerial}
                disabled={isPending}
                placeholder="Escanea el número de serie y presiona Enter..."
              />
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleRecibirAccesorio}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="w-full space-y-1.5 sm:max-w-xs">
              <Label htmlFor="cantidad-acc">
                Cantidad recibida (máx.{" "}
                {lineaActiva.cantidadOrdenada - lineaActiva.cantidadRecibida})
              </Label>
              <Input
                id="cantidad-acc"
                type="number"
                min={1}
                max={lineaActiva.cantidadOrdenada - lineaActiva.cantidadRecibida}
                required
                disabled={isPending}
                value={cantidadAccesorio}
                onChange={(e) => setCantidadAccesorio(e.target.value)}
                className="min-h-11 bg-white font-mono tabular-nums"
              />
            </div>
            <Button
              type="submit"
              disabled={isPending}
              className="min-h-11 bg-slate-900 px-5 text-white hover:bg-slate-800"
            >
              {isPending ? "Registrando..." : "Registrar recepción de accesorio"}
            </Button>
          </form>
        )}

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
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 p-4">
          <h2 className="font-semibold text-slate-900">
            Ingresos registrados en esta sesión
          </h2>
          <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-800 tabular-nums">
            {lecturas.length}
          </span>
        </div>

        {lecturas.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            Todavía no se han registrado ingresos en esta sesión.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {lecturas.map((lectura) => (
              <div
                key={lectura.id}
                className="flex items-center justify-between gap-4 p-4"
              >
                <div>
                  <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {lectura.codigo}
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-mono">{lectura.sku}</span> ·{" "}
                    {lectura.producto} ·{" "}
                    <span className="font-mono tabular-nums">
                      {lectura.ordenCodigo}
                    </span>{" "}
                    · {lectura.hora}
                  </p>
                </div>

                <span className="rounded-full border border-emerald-300 bg-emerald-100 px-3 py-0.5 text-xs font-medium text-emerald-800">
                  DISPONIBLE
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
