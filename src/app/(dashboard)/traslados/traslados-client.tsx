"use client";

import type { EstadoTraslado } from "@prisma/client";
import {
  ArrowLeftRight,
  Eye,
  PackageCheck,
  Plus,
  Send,
  Trash2,
  Warehouse,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  cancelarOrdenTrasladoAction,
  createOrdenTrasladoAction,
  despacharOrdenTrasladoAction,
  recibirOrdenTrasladoAction,
  validarUnidadParaTrasladoAction,
} from "@/actions/traslados.actions";
import { EstadoTrasladoBadge } from "@/components/badges";
import { BarcodeScannerInput } from "@/components/scanner/barcode-scanner-input";
import { DataTable, type Columna } from "@/components/shared/data_table";
import { EstadoVacio } from "@/components/shared/estado_vacio";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface TrasladoBodegaOption {
  id: string;
  codigo: string;
  nombre: string;
  ubicaciones: { id: string; codigo: string }[];
}

export interface TrasladoProductoOption {
  id: string;
  sku: string;
  nombre: string;
  requiereSerie: boolean;
}

export interface TrasladoDetalleRow {
  id: string;
  productoId: string;
  sku: string;
  nombreProducto: string;
  requiereSerie: boolean;
  cantidad: number;
  cantidadRecibida: number;
}

export interface TrasladoOrdenRow {
  id: string;
  codigo: string;
  estado: EstadoTraslado;
  bodegaOrigenId: string;
  bodegaOrigenCodigo: string;
  bodegaOrigenNombre: string;
  bodegaDestinoId: string;
  bodegaDestinoCodigo: string;
  bodegaDestinoNombre: string;
  ubicacionesDestino: { id: string; codigo: string }[];
  creadoPorNombre: string;
  recibidoPorNombre: string | null;
  observaciones: string | null;
  fechaEnvio: string | null;
  fechaRecepcion: string | null;
  createdAt: string;
  detalles: TrasladoDetalleRow[];
  seriesDespachadas: { numeroSerie: string; sku: string }[];
}

interface TrasladosClientProps {
  traslados: TrasladoOrdenRow[];
  bodegas: TrasladoBodegaOption[];
  productos: TrasladoProductoOption[];
  canEdit: boolean;
  userBodegaId: string | null;
  userBodegaCodigo: string | null;
}

interface LineaDraft {
  productoId: string;
  cantidad: string;
}

export default function TrasladosClient({
  traslados,
  bodegas,
  productos,
  canEdit,
  userBodegaId,
  userBodegaCodigo,
}: TrasladosClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Formulario nueva orden
  const [bodegaOrigenId, setBodegaOrigenId] = useState(userBodegaId ?? "");
  const [bodegaDestinoId, setBodegaDestinoId] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [lineas, setLineas] = useState<LineaDraft[]>([
    { productoId: "", cantidad: "1" },
  ]);

  // Modal Despacho (PENDIENTE -> EN_TRANSITO)
  const [ordenDespacho, setOrdenDespacho] = useState<TrasladoOrdenRow | null>(
    null
  );
  const [seriesSalida, setSeriesSalida] = useState<
    { numeroSerie: string; sku: string }[]
  >([]);
  const [errorDespacho, setErrorDespacho] = useState<string | null>(null);

  // Modal Recepción (EN_TRANSITO -> RECIBIDA)
  const [ordenRecepcion, setOrdenRecepcion] =
    useState<TrasladoOrdenRow | null>(null);
  const [seriesEntrada, setSeriesEntrada] = useState<string[]>([]);
  const [ubicacionDestinoId, setUbicacionDestinoId] = useState("");
  const [errorRecepcion, setErrorRecepcion] = useState<string | null>(null);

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

  const handleCrearOrden = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canEdit) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await createOrdenTrasladoAction({
        bodegaOrigenId,
        bodegaDestinoId,
        observaciones,
        lineas: lineas.map((l) => ({
          productoId: l.productoId,
          cantidad: Number(l.cantidad),
        })),
      });

      if (!res.ok) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      if (!userBodegaId) setBodegaOrigenId("");
      setBodegaDestinoId("");
      setObservaciones("");
      setLineas([{ productoId: "", cantidad: "1" }]);
      setFeedback({
        type: "success",
        text: res.message ?? "Orden de traslado creada.",
      });
      router.refresh();
    });
  };

  const abrirModalDespacho = (orden: TrasladoOrdenRow) => {
    setOrdenDespacho(orden);
    setSeriesSalida([]);
    setErrorDespacho(null);
  };

  const handleScanSalida = (codigo: string) => {
    if (!ordenDespacho) return;
    const limpio = codigo.trim().toUpperCase();
    if (!limpio) return;
    setErrorDespacho(null);

    if (seriesSalida.some((s) => s.numeroSerie === limpio)) {
      setErrorDespacho(`La serie ${limpio} ya fue escaneada.`);
      return;
    }

    startTransition(async () => {
      const res = await validarUnidadParaTrasladoAction({
        codigo: limpio,
        bodegaOrigenId: ordenDespacho.bodegaOrigenId,
      });

      if (!res.ok) {
        setErrorDespacho(res.error);
        return;
      }

      if (
        seriesSalida.some((s) => s.numeroSerie === res.data.numeroSerie)
      ) {
        setErrorDespacho(
          `La unidad ${res.data.numeroSerie} ya fue agregada.`
        );
        return;
      }

      const detalleSku = ordenDespacho.detalles.find(
        (d) => d.productoId === res.data.productoId && d.requiereSerie
      );
      if (!detalleSku) {
        setErrorDespacho(
          `El SKU ${res.data.sku} no está incluido en las líneas serializadas del traslado.`
        );
        return;
      }

      const actualesSku = seriesSalida.filter(
        (s) => s.sku === res.data.sku
      ).length;
      if (actualesSku >= detalleSku.cantidad) {
        setErrorDespacho(
          `Ya se escanearon todas las unidades requeridas para ${res.data.sku} (${detalleSku.cantidad}).`
        );
        return;
      }

      setSeriesSalida((prev) => [
        ...prev,
        { numeroSerie: res.data.numeroSerie, sku: res.data.sku },
      ]);
    });
  };

  const handleConfirmarDespacho = () => {
    if (!ordenDespacho) return;
    setErrorDespacho(null);

    startTransition(async () => {
      const res = await despacharOrdenTrasladoAction({
        ordenTrasladoId: ordenDespacho.id,
        series: seriesSalida.map((s) => s.numeroSerie),
      });

      if (!res.ok) {
        setErrorDespacho(res.error);
        return;
      }

      setOrdenDespacho(null);
      setSeriesSalida([]);
      setFeedback({
        type: "success",
        text: res.message ?? "Traslado despachado.",
      });
      router.refresh();
    });
  };

  const abrirModalRecepcion = (orden: TrasladoOrdenRow) => {
    setOrdenRecepcion(orden);
    setSeriesEntrada([]);
    setUbicacionDestinoId("");
    setErrorRecepcion(null);
  };

  const handleScanEntrada = (codigo: string) => {
    if (!ordenRecepcion) return;
    const limpio = codigo.trim().toUpperCase();
    if (!limpio) return;
    setErrorRecepcion(null);

    const pertenece = ordenRecepcion.seriesDespachadas.some(
      (s) => s.numeroSerie === limpio
    );
    if (!pertenece) {
      setErrorRecepcion(
        `La serie ${limpio} no corresponde a los equipos despachados en ${ordenRecepcion.codigo}.`
      );
      return;
    }

    if (seriesEntrada.includes(limpio)) {
      setErrorRecepcion(`La serie ${limpio} ya fue confirmada.`);
      return;
    }

    setSeriesEntrada((prev) => [...prev, limpio]);
  };

  const handleConfirmarRecepcion = () => {
    if (!ordenRecepcion) return;
    setErrorRecepcion(null);

    startTransition(async () => {
      const res = await recibirOrdenTrasladoAction({
        ordenTrasladoId: ordenRecepcion.id,
        series: seriesEntrada,
        ubicacionDestinoId: ubicacionDestinoId || undefined,
      });

      if (!res.ok) {
        setErrorRecepcion(res.error);
        return;
      }

      setOrdenRecepcion(null);
      setSeriesEntrada([]);
      setFeedback({
        type: "success",
        text: res.message ?? "Traslado recibido en bodega destino.",
      });
      router.refresh();
    });
  };

  const handleCancelar = (orden: TrasladoOrdenRow) => {
    if (!canEdit) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await cancelarOrdenTrasladoAction({
        ordenTrasladoId: orden.id,
      });

      if (!res.ok) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setFeedback({
        type: "success",
        text: res.message ?? "Traslado cancelado.",
      });
      router.refresh();
    });
  };

  const columnas: Columna<TrasladoOrdenRow>[] = [
    {
      clave: "codigo",
      titulo: "Código",
      esCodigo: true,
      render: (fila) => fila.codigo,
    },
    {
      clave: "origen",
      titulo: "Origen",
      render: (fila) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
            {fila.bodegaOrigenCodigo}
          </p>
          <p className="text-xs text-slate-500">{fila.bodegaOrigenNombre}</p>
        </div>
      ),
    },
    {
      clave: "destino",
      titulo: "Destino",
      render: (fila) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
            {fila.bodegaDestinoCodigo}
          </p>
          <p className="text-xs text-slate-500">{fila.bodegaDestinoNombre}</p>
        </div>
      ),
    },
    {
      clave: "items",
      titulo: "Detalle SKUs",
      render: (fila) => (
        <div className="space-y-0.5 text-xs">
          {fila.detalles.map((d) => (
            <p key={d.id} className="font-mono text-slate-700 tabular-nums">
              {d.sku} × {d.cantidad}
            </p>
          ))}
        </div>
      ),
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (fila) => <EstadoTrasladoBadge estado={fila.estado} />,
    },
    {
      clave: "fecha",
      titulo: "Fecha",
      esCodigo: true,
      render: (fila) => new Date(fila.createdAt).toLocaleDateString("es-EC"),
    },
    ...(canEdit
      ? [
          {
            clave: "acciones",
            titulo: "Acciones",
            alinearDerecha: true,
            render: (fila: TrasladoOrdenRow) => {
              const puedeDespachar =
                fila.estado === "PENDIENTE" &&
                (!userBodegaId || fila.bodegaOrigenId === userBodegaId);
              const puedeCancelar =
                fila.estado === "PENDIENTE" &&
                (!userBodegaId || fila.bodegaOrigenId === userBodegaId);
              const puedeRecibir =
                fila.estado === "EN_TRANSITO" &&
                (!userBodegaId || fila.bodegaDestinoId === userBodegaId);

              return (
                <div className="inline-flex items-center gap-1.5">
                  {puedeDespachar ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={() => abrirModalDespacho(fila)}
                      className="gap-1 bg-indigo-600 text-white hover:bg-indigo-700"
                    >
                      <Send className="size-3.5" />
                      Despachar
                    </Button>
                  ) : null}
                  {puedeRecibir ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={() => abrirModalRecepcion(fila)}
                      className="gap-1 bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <PackageCheck className="size-3.5" />
                      Recibir
                    </Button>
                  ) : null}
                  {puedeCancelar ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleCancelar(fila)}
                      className="gap-1 border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="size-3.5" />
                      Cancelar
                    </Button>
                  ) : null}
                  {!puedeDespachar && !puedeRecibir && !puedeCancelar ? (
                    <span className="text-xs text-slate-400">—</span>
                  ) : null}
                </div>
              );
            },
          },
        ]
      : []),
  ];

  const totalSerialesDespacho = ordenDespacho
    ? ordenDespacho.detalles
        .filter((d) => d.requiereSerie)
        .reduce((sum, d) => sum + d.cantidad, 0)
    : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <ArrowLeftRight className="size-4 text-slate-700" />
            Movimientos entre Bodegas
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Traslados entre Bodegas
          </h1>
          <p className="text-sm text-slate-600">
            Flujo atómico PENDIENTE → EN_TRANSITO → RECIBIDA con control de series y stock de accesorios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!canEdit ? (
            <span className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-800">
              <Eye className="size-4" />
              Modo solo lectura (GERENTE)
            </span>
          ) : null}
          {userBodegaCodigo ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-800 tabular-nums">
              <Warehouse className="size-3.5" />
              Bodega {userBodegaCodigo}
            </span>
          ) : null}
        </div>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              : "rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {canEdit ? (
        <form
          onSubmit={handleCrearOrden}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-900">
              Nueva orden de traslado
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
              Agregar producto
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="tr-origen">Bodega origen *</Label>
              <select
                id="tr-origen"
                required
                disabled={isPending || Boolean(userBodegaId)}
                value={bodegaOrigenId}
                onChange={(e) => {
                  const next = e.target.value;
                  setBodegaOrigenId(next);
                  if (bodegaDestinoId === next) setBodegaDestinoId("");
                }}
                className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="">Selecciona bodega origen</option>
                {bodegas.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.codigo} — {b.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tr-destino">Bodega destino *</Label>
              <select
                id="tr-destino"
                required
                disabled={isPending}
                value={bodegaDestinoId}
                onChange={(e) => setBodegaDestinoId(e.target.value)}
                className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="">Selecciona bodega destino</option>
                {bodegas
                  .filter((b) => b.id !== bodegaOrigenId)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.codigo} — {b.nombre}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tr-obs">Observaciones</Label>
              <Input
                id="tr-obs"
                disabled={isPending}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Motivo o guía interna..."
                className="min-h-11"
              />
            </div>
          </div>

          <div className="space-y-2">
            {lineas.map((linea, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="space-y-1 sm:col-span-8">
                  <Label htmlFor={`tr-prod-${idx}`}>Producto *</Label>
                  <select
                    id={`tr-prod-${idx}`}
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
                        {p.sku} — {p.nombre} (
                        {p.requiereSerie ? "Serializado" : "Accesorio"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1 sm:col-span-3">
                  <Label htmlFor={`tr-qty-${idx}`}>Cantidad *</Label>
                  <Input
                    id={`tr-qty-${idx}`}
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

                <div className="flex justify-end sm:col-span-1">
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
            ))}
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isPending || !bodegaOrigenId || !bodegaDestinoId}
              className="min-h-11 bg-slate-900 px-5 text-white hover:bg-slate-800"
            >
              {isPending ? "Creando..." : "Crear orden de traslado"}
            </Button>
          </div>
        </form>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Historial de órdenes de traslado ({traslados.length})
        </h2>

        {traslados.length === 0 ? (
          <EstadoVacio
            titulo="No hay traslados registrados"
            descripcion="Las órdenes de traslado creadas entre bodegas aparecerán aquí."
          />
        ) : (
          <DataTable
            columnas={columnas}
            datos={traslados}
            textoBusqueda={(fila) =>
              [
                fila.codigo,
                fila.bodegaOrigenCodigo,
                fila.bodegaOrigenNombre,
                fila.bodegaDestinoCodigo,
                fila.bodegaDestinoNombre,
                fila.estado,
                ...fila.detalles.map((d) => d.sku),
              ].join(" ")
            }
            placeholderBusqueda="Buscar por código TR, bodega, SKU o estado..."
          />
        )}
      </section>

      {/* Modal Despacho (PENDIENTE -> EN_TRANSITO) */}
      <Dialog
        open={Boolean(ordenDespacho)}
        onOpenChange={(open) => !open && setOrdenDespacho(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="size-4" />
              Despachar traslado{" "}
              <span className="font-mono">{ordenDespacho?.codigo}</span>
            </DialogTitle>
            <DialogDescription>
              Origen {ordenDespacho?.bodegaOrigenCodigo} → Destino{" "}
              {ordenDespacho?.bodegaDestinoCodigo}.
              {totalSerialesDespacho > 0
                ? ` Escanea ${totalSerialesDespacho} unidad(es) serializada(s) para pasarlas a EN_TRANSITO.`
                : " Confirma la salida de accesorios."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {errorDespacho ? (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {errorDespacho}
              </div>
            ) : null}

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
              {ordenDespacho?.detalles.map((d) => (
                <div key={d.id} className="flex justify-between font-mono tabular-nums">
                  <span>
                    {d.sku} ({d.requiereSerie ? "Serial" : "Acc."})
                  </span>
                  <span>
                    {d.requiereSerie
                      ? `${seriesSalida.filter((s) => s.sku === d.sku).length} / ${d.cantidad}`
                      : `${d.cantidad} uds`}
                  </span>
                </div>
              ))}
            </div>

            {totalSerialesDespacho > 0 ? (
              <div className="space-y-2">
                <Label>Escanear serie o IMEI saliente</Label>
                <BarcodeScannerInput
                  onScan={handleScanSalida}
                  disabled={isPending}
                  placeholder="Escanea el código y presiona Enter..."
                />
                {seriesSalida.length > 0 ? (
                  <ul className="max-h-40 space-y-1 overflow-y-auto pt-1">
                    {seriesSalida.map((s) => (
                      <li
                        key={s.numeroSerie}
                        className="flex items-center justify-between rounded border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs tabular-nums"
                      >
                        <span>
                          {s.numeroSerie} ({s.sku})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSeriesSalida((prev) =>
                              prev.filter((x) => x.numeroSerie !== s.numeroSerie)
                            )
                          }
                          className="text-rose-600 hover:underline"
                        >
                          Quitar
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOrdenDespacho(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={
                isPending || seriesSalida.length !== totalSerialesDespacho
              }
              onClick={handleConfirmarDespacho}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {isPending ? "Despachando..." : "Confirmar salida EN_TRANSITO"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Recepción (EN_TRANSITO -> RECIBIDA) */}
      <Dialog
        open={Boolean(ordenRecepcion)}
        onOpenChange={(open) => !open && setOrdenRecepcion(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PackageCheck className="size-4" />
              Recibir traslado{" "}
              <span className="font-mono">{ordenRecepcion?.codigo}</span>
            </DialogTitle>
            <DialogDescription>
              Ingreso en {ordenRecepcion?.bodegaDestinoCodigo} desde{" "}
              {ordenRecepcion?.bodegaOrigenCodigo}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {errorRecepcion ? (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {errorRecepcion}
              </div>
            ) : null}

            {ordenRecepcion && ordenRecepcion.ubicacionesDestino.length > 0 ? (
              <div className="space-y-1.5">
                <Label htmlFor="ub-destino">
                  Ubicación física en destino (opcional)
                </Label>
                <select
                  id="ub-destino"
                  value={ubicacionDestinoId}
                  onChange={(e) => setUbicacionDestinoId(e.target.value)}
                  className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 font-mono text-sm tabular-nums"
                >
                  <option value="">Sin ubicación específica</option>
                  {ordenRecepcion.ubicacionesDestino.map((ub) => (
                    <option key={ub.id} value={ub.id}>
                      {ub.codigo}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {ordenRecepcion && ordenRecepcion.seriesDespachadas.length > 0 ? (
              <div className="space-y-2">
                <Label>
                  Confirmar recepción escaneando las{" "}
                  {ordenRecepcion.seriesDespachadas.length} series esperadas (
                  {seriesEntrada.length}/
                  {ordenRecepcion.seriesDespachadas.length})
                </Label>
                <BarcodeScannerInput
                  onScan={handleScanEntrada}
                  disabled={isPending}
                  placeholder="Escanea la serie recibida y presiona Enter..."
                />
                <div className="max-h-40 space-y-1 overflow-y-auto pt-1">
                  {ordenRecepcion.seriesDespachadas.map((s) => {
                    const confirmada = seriesEntrada.includes(s.numeroSerie);
                    return (
                      <div
                        key={s.numeroSerie}
                        className={`flex items-center justify-between rounded border px-3 py-1.5 font-mono text-xs tabular-nums ${
                          confirmada
                            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        <span>
                          {s.numeroSerie} ({s.sku})
                        </span>
                        <span>{confirmada ? "Confirmada" : "Pendiente"}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Confirma el ingreso de los accesorios en{" "}
                <span className="font-mono font-semibold">
                  {ordenRecepcion?.bodegaDestinoCodigo}
                </span>
                .
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOrdenRecepcion(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={
                isPending ||
                (ordenRecepcion
                  ? seriesEntrada.length !==
                    ordenRecepcion.seriesDespachadas.length
                  : true)
              }
              onClick={handleConfirmarRecepcion}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isPending ? "Recibiendo..." : "Confirmar recepción DISPONIBLE"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
