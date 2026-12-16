"use client";

import type { EstadoUnidad } from "@prisma/client";
import {
  AlertTriangle,
  Boxes,
  History,
  Search,
  SlidersHorizontal,
  Warehouse,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  ajustarStockAccesorioAction,
  bajaManualUnidadAction,
  buscarTrazabilidadSerieAction,
  type TrazabilidadUnidadResult,
} from "@/actions/inventario.actions";
import { EstadoUnidadBadge } from "@/components/badges";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface InventarioUnidadRow {
  id: string;
  numeroSerie: string;
  imei1: string | null;
  imei2: string | null;
  estado: EstadoUnidad;
  sku: string;
  productoNombre: string;
  marca: string;
  bodegaCodigo: string;
  bodegaNombre: string;
  ubicacionCodigo: string | null;
  fechaIngreso: string;
  costoAdquisicion?: string;
}

export interface InventarioAccesorioRow {
  id: string;
  sku: string;
  productoNombre: string;
  marca: string;
  bodegaCodigo: string;
  bodegaNombre: string;
  cantidadDisponible: number;
  cantidadReservada: number;
  stockMinimo: number;
  costoPromedio?: string;
}

export interface InventarioMovimientoUnidadRow {
  id: string;
  numeroSerie: string;
  sku: string;
  accion: string;
  estadoAnterior: EstadoUnidad | null;
  estadoNuevo: EstadoUnidad;
  referencia: string | null;
  notas: string | null;
  usuarioNombre: string;
  createdAt: string;
}

export interface InventarioMovimientoAccesorioRow {
  id: string;
  sku: string;
  productoNombre: string;
  bodegaCodigo: string;
  accion: string;
  cantidad: number;
  saldoResultante: number;
  referencia: string | null;
  notas: string | null;
  usuarioNombre: string;
  createdAt: string;
}

interface InventarioClientProps {
  unidades: InventarioUnidadRow[];
  accesorios: InventarioAccesorioRow[];
  movimientosUnidades: InventarioMovimientoUnidadRow[];
  movimientosAccesorios: InventarioMovimientoAccesorioRow[];
  canViewCosts: boolean;
  canAdjust: boolean;
  bodegaAsignadaCodigo: string | null;
}

export default function InventarioClient({
  unidades,
  accesorios,
  movimientosUnidades,
  movimientosAccesorios,
  canViewCosts,
  canAdjust,
  bodegaAsignadaCodigo,
}: InventarioClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState("unidades");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Trazabilidad por serie/IMEI
  const [codigoBusqueda, setCodigoBusqueda] = useState("");
  const [trazabilidad, setTrazabilidad] =
    useState<TrazabilidadUnidadResult | null>(null);
  const [trazabilidadError, setTrazabilidadError] = useState<string | null>(
    null
  );

  // Modal Baja Manual
  const [unidadBaja, setUnidadBaja] = useState<InventarioUnidadRow | null>(
    null
  );
  const [motivoBaja, setMotivoBaja] = useState("");
  const [errorBaja, setErrorBaja] = useState<string | null>(null);

  // Modal Ajuste Accesorio
  const [accesorioAjuste, setAccesorioAjuste] =
    useState<InventarioAccesorioRow | null>(null);
  const [deltaAjuste, setDeltaAjuste] = useState("1");
  const [motivoAjuste, setMotivoAjuste] = useState("");
  const [errorAjuste, setErrorAjuste] = useState<string | null>(null);

  function consultarTrazabilidad(codigo: string) {
    const limpio = codigo.trim().toUpperCase();
    if (!limpio) return;
    setCodigoBusqueda(limpio);
    setTrazabilidadError(null);
    setTab("trazabilidad");

    startTransition(async () => {
      const res = await buscarTrazabilidadSerieAction({ codigo: limpio });
      if (!res.ok) {
        setTrazabilidad(null);
        setTrazabilidadError(res.error);
        return;
      }
      setTrazabilidad(res.data);
    });
  }

  function handleConfirmarBaja(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!unidadBaja) return;
    setErrorBaja(null);

    startTransition(async () => {
      const res = await bajaManualUnidadAction({
        unidadId: unidadBaja.id,
        motivo: motivoBaja,
      });

      if (!res.ok) {
        setErrorBaja(res.error);
        return;
      }

      setUnidadBaja(null);
      setMotivoBaja("");
      setFeedback({
        type: "success",
        text: res.message ?? "Baja manual registrada.",
      });
      router.refresh();
    });
  }

  function handleConfirmarAjuste(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!accesorioAjuste) return;
    setErrorAjuste(null);

    startTransition(async () => {
      const res = await ajustarStockAccesorioAction({
        stockAccesorioId: accesorioAjuste.id,
        delta: Number(deltaAjuste),
        motivo: motivoAjuste,
      });

      if (!res.ok) {
        setErrorAjuste(res.error);
        return;
      }

      setAccesorioAjuste(null);
      setDeltaAjuste("1");
      setMotivoAjuste("");
      setFeedback({
        type: "success",
        text: res.message ?? "Ajuste de stock aplicado.",
      });
      router.refresh();
    });
  }

  const valoracionUnidades = canViewCosts
    ? unidades
        .filter((u) => u.estado !== "BAJA" && u.estado !== "DESPACHADO")
        .reduce((acc, u) => acc + Number(u.costoAdquisicion ?? 0), 0)
    : 0;
  const valoracionAccesorios = canViewCosts
    ? accesorios.reduce(
        (acc, a) =>
          acc +
          (a.cantidadDisponible + a.cantidadReservada) *
            Number(a.costoPromedio ?? 0),
        0
      )
    : 0;

  const columnasUnidades: Columna<InventarioUnidadRow>[] = [
    {
      clave: "numeroSerie",
      titulo: "Serie",
      esCodigo: true,
      render: (u) => (
        <button
          type="button"
          onClick={() => consultarTrazabilidad(u.numeroSerie)}
          className="font-mono text-xs font-semibold text-indigo-700 hover:underline tabular-nums"
        >
          {u.numeroSerie}
        </button>
      ),
    },
    {
      clave: "producto",
      titulo: "Producto",
      render: (u) => (
        <div>
          <p className="font-medium text-slate-900">{u.productoNombre}</p>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            {u.sku} · {u.marca}
          </p>
        </div>
      ),
    },
    {
      clave: "imei",
      titulo: "IMEI 1 / 2",
      esCodigo: true,
      render: (u) =>
        u.imei1 || u.imei2
          ? [u.imei1, u.imei2].filter(Boolean).join(" / ")
          : "—",
    },
    {
      clave: "bodega",
      titulo: "Bodega / Ubicación",
      render: (u) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
            {u.bodegaCodigo}
          </p>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            {u.ubicacionCodigo ?? "Sin ubicación"}
          </p>
        </div>
      ),
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (u) => <EstadoUnidadBadge estado={u.estado} />,
    },
    ...(canViewCosts
      ? [
          {
            clave: "costo",
            titulo: "Costo Adq.",
            esCodigo: true,
            alinearDerecha: true,
            render: (u: InventarioUnidadRow) =>
              u.costoAdquisicion ? `$${u.costoAdquisicion}` : "—",
          },
        ]
      : []),
    {
      clave: "acciones",
      titulo: "Acciones",
      alinearDerecha: true,
      render: (u) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => consultarTrazabilidad(u.numeroSerie)}
            className="gap-1"
          >
            <History className="size-3.5" />
            Historial
          </Button>
          {canAdjust && u.estado === "DISPONIBLE" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setUnidadBaja(u);
                setMotivoBaja("");
                setErrorBaja(null);
              }}
              className="border-rose-200 text-rose-700 hover:bg-rose-50"
            >
              Baja
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const columnasAccesorios: Columna<InventarioAccesorioRow>[] = [
    {
      clave: "sku",
      titulo: "SKU",
      esCodigo: true,
      render: (a) => a.sku,
    },
    {
      clave: "producto",
      titulo: "Producto",
      render: (a) => (
        <div>
          <p className="font-medium text-slate-900">{a.productoNombre}</p>
          <p className="text-xs text-slate-500">{a.marca}</p>
        </div>
      ),
    },
    {
      clave: "bodega",
      titulo: "Bodega",
      render: (a) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
            {a.bodegaCodigo}
          </p>
          <p className="text-xs text-slate-500">{a.bodegaNombre}</p>
        </div>
      ),
    },
    {
      clave: "disponible",
      titulo: "Disponible",
      esCodigo: true,
      alinearDerecha: true,
      render: (a) => (
        <span
          className={
            a.cantidadDisponible <= a.stockMinimo
              ? "font-semibold text-rose-700"
              : "text-slate-900"
          }
        >
          {a.cantidadDisponible}
        </span>
      ),
    },
    {
      clave: "reservada",
      titulo: "Reservado",
      esCodigo: true,
      alinearDerecha: true,
      render: (a) => a.cantidadReservada,
    },
    {
      clave: "stockMinimo",
      titulo: "Mínimo",
      esCodigo: true,
      alinearDerecha: true,
      render: (a) => a.stockMinimo,
    },
    ...(canViewCosts
      ? [
          {
            clave: "costoPromedio",
            titulo: "Costo Prom.",
            esCodigo: true,
            alinearDerecha: true,
            render: (a: InventarioAccesorioRow) =>
              a.costoPromedio ? `$${a.costoPromedio}` : "—",
          },
        ]
      : []),
    ...(canAdjust
      ? [
          {
            clave: "acciones",
            titulo: "Acciones",
            alinearDerecha: true,
            render: (a: InventarioAccesorioRow) => (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAccesorioAjuste(a);
                  setDeltaAjuste("1");
                  setMotivoAjuste("");
                  setErrorAjuste(null);
                }}
                className="gap-1"
              >
                <SlidersHorizontal className="size-3.5" />
                Ajustar
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <Boxes className="size-4 text-slate-700" />
            Existencias, Kardex y Trazabilidad
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Inventario
          </h1>
          <p className="text-sm text-slate-600">
            Control de unidades serializadas, stock de accesorios por bodega e historial inmutable de movimientos.
          </p>
        </div>

        {bodegaAsignadaCodigo ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-800 tabular-nums">
            <Warehouse className="size-3.5" />
            Alcance: {bodegaAsignadaCodigo}
          </span>
        ) : null}
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "rounded-lg border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
              : "rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Unidades registradas</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {unidades.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Disponibles en bodega</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {unidades.filter((u) => u.estado === "DISPONIBLE").length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">En tránsito entre bodegas</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-blue-700 tabular-nums">
            {unidades.filter((u) => u.estado === "EN_TRANSITO").length}
          </p>
        </div>
        {canViewCosts ? (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Valorización en inventario</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              ${(valoracionUnidades + valoracionAccesorios).toFixed(2)}
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Accesorios bajo mínimo</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
              {
                accesorios.filter(
                  (a) => a.cantidadDisponible <= a.stockMinimo
                ).length
              }
            </p>
          </div>
        )}
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="unidades">
            Unidades Serializadas ({unidades.length})
          </TabsTrigger>
          <TabsTrigger value="accesorios">
            Stock de Accesorios ({accesorios.length})
          </TabsTrigger>
          <TabsTrigger value="trazabilidad">
            Trazabilidad y Kardex
          </TabsTrigger>
        </TabsList>

        <TabsContent value="unidades" className="space-y-4">
          {unidades.length === 0 ? (
            <EstadoVacio
              titulo="No hay unidades registradas"
              descripcion="Las unidades ingresadas mediante recepción de órdenes de compra aparecerán aquí."
            />
          ) : (
            <DataTable
              columnas={columnasUnidades}
              datos={unidades}
              textoBusqueda={(u) =>
                [
                  u.numeroSerie,
                  u.imei1 ?? "",
                  u.imei2 ?? "",
                  u.sku,
                  u.productoNombre,
                  u.bodegaCodigo,
                  u.bodegaNombre,
                  u.estado,
                ].join(" ")
              }
              placeholderBusqueda="Buscar por serie, IMEI, SKU, producto o bodega..."
            />
          )}
        </TabsContent>

        <TabsContent value="accesorios" className="space-y-4">
          {accesorios.length === 0 ? (
            <EstadoVacio
              titulo="No hay stock de accesorios"
              descripcion="Los accesorios recibidos sin número de serie aparecerán aquí."
            />
          ) : (
            <DataTable
              columnas={columnasAccesorios}
              datos={accesorios}
              textoBusqueda={(a) =>
                [a.sku, a.productoNombre, a.marca, a.bodegaCodigo, a.bodegaNombre].join(" ")
              }
              placeholderBusqueda="Buscar por SKU, producto o bodega..."
            />
          )}
        </TabsContent>

        <TabsContent value="trazabilidad" className="space-y-6">
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">
              Consulta de trazabilidad por Serie o IMEI
            </h2>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <BarcodeScannerInput
                  onScan={consultarTrazabilidad}
                  disabled={isPending}
                  placeholder="Escanea o ingresa número de serie / IMEI y presiona Enter"
                />
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  consultarTrazabilidad(codigoBusqueda);
                }}
                className="flex gap-2"
              >
                <Input
                  value={codigoBusqueda}
                  onChange={(e) => setCodigoBusqueda(e.target.value.toUpperCase())}
                  placeholder="Código manual..."
                  className="h-12 w-52 font-mono uppercase tabular-nums"
                />
                <Button
                  type="submit"
                  disabled={isPending}
                  className="h-12 gap-2 bg-slate-900 px-4 text-white hover:bg-slate-800"
                >
                  <Search className="size-4" />
                  Buscar
                </Button>
              </form>
            </div>

            {trazabilidadError ? (
              <div
                role="alert"
                className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                {trazabilidadError}
              </div>
            ) : null}

            {trazabilidad ? (
              <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {trazabilidad.numeroSerie}
                    </p>
                    <p className="text-sm text-slate-600">
                      <span className="font-mono">{trazabilidad.sku}</span> —{" "}
                      {trazabilidad.productoNombre}
                    </p>
                  </div>
                  <EstadoUnidadBadge estado={trazabilidad.estado} />
                </div>

                <div className="grid gap-3 border-t border-slate-200 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-slate-500">Bodega / Ubicación</p>
                    <p className="font-mono font-semibold text-slate-900 tabular-nums">
                      {trazabilidad.bodegaCodigo} ·{" "}
                      {trazabilidad.ubicacionCodigo ?? "Sin ubicación"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">IMEI 1 / IMEI 2</p>
                    <p className="font-mono text-slate-900 tabular-nums">
                      {[trazabilidad.imei1, trazabilidad.imei2]
                        .filter(Boolean)
                        .join(" / ") || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Origen (OC / Proveedor)</p>
                    <p className="font-mono text-slate-900 tabular-nums">
                      {trazabilidad.ordenCompraCodigo ?? "—"} ·{" "}
                      {trazabilidad.proveedorRazonSocial}
                    </p>
                  </div>
                  {canViewCosts ? (
                    <div>
                      <p className="text-slate-500">Costo adquisición</p>
                      <p className="font-mono font-semibold text-slate-900 tabular-nums">
                        {trazabilidad.costoAdquisicion
                          ? `$${trazabilidad.costoAdquisicion}`
                          : "—"}
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Historial inmutable ({trazabilidad.historial.length})
                  </h3>
                  <div className="space-y-2">
                    {trazabilidad.historial.map((mov) => (
                      <div
                        key={mov.id}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs sm:flex-row sm:items-center"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-semibold text-slate-900">
                              {mov.accion}
                            </span>
                            {mov.referencia ? (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700 tabular-nums">
                                {mov.referencia}
                              </span>
                            ) : null}
                            <EstadoUnidadBadge estado={mov.estadoNuevo} />
                          </div>
                          {mov.notas ? (
                            <p className="text-slate-600">{mov.notas}</p>
                          ) : null}
                        </div>
                        <div className="text-right text-slate-500">
                          <p>{mov.usuarioNombre}</p>
                          <p className="font-mono tabular-nums">
                            {new Date(mov.createdAt).toLocaleString("es-EC")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-base font-semibold text-slate-900">
                Kardex reciente de Unidades Físicas
              </h3>
              {movimientosUnidades.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Sin movimientos recientes.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {movimientosUnidades.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-slate-900 tabular-nums">
                          {m.numeroSerie} · {m.accion}
                        </p>
                        <p className="text-slate-500">
                          {m.sku} {m.referencia ? `· ${m.referencia}` : ""} ·{" "}
                          {m.usuarioNombre}
                        </p>
                      </div>
                      <EstadoUnidadBadge estado={m.estadoNuevo} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-base font-semibold text-slate-900">
                Kardex reciente de Accesorios
              </h3>
              {movimientosAccesorios.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Sin movimientos recientes.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {movimientosAccesorios.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-mono font-semibold text-slate-900 tabular-nums">
                          {m.sku} ({m.bodegaCodigo}) · {m.accion}
                        </p>
                        <p className="text-slate-500">
                          {m.notas ?? m.productoNombre} · {m.usuarioNombre}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <p
                          className={
                            m.cantidad >= 0
                              ? "font-semibold text-emerald-700"
                              : "font-semibold text-rose-700"
                          }
                        >
                          {m.cantidad >= 0 ? `+${m.cantidad}` : m.cantidad}
                        </p>
                        <p className="text-slate-500">
                          Saldo: {m.saldoResultante}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog
        open={Boolean(unidadBaja)}
        onOpenChange={(open) => !open && setUnidadBaja(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-700">
              <AlertTriangle className="size-4" />
              Baja manual de unidad
            </DialogTitle>
            <DialogDescription>
              Retira definitivamente la serie{" "}
              <span className="font-mono font-semibold text-slate-900">
                {unidadBaja?.numeroSerie}
              </span>{" "}
              por daño o pérdida. Se registrará en HistorialMovimiento y LogAuditoriaSistema.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmarBaja} className="space-y-4">
            {errorBaja ? (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {errorBaja}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="motivo-baja">Motivo obligatorio *</Label>
              <Input
                id="motivo-baja"
                required
                minLength={5}
                value={motivoBaja}
                onChange={(e) => setMotivoBaja(e.target.value)}
                placeholder="Ej. Daño físico irreparable en bodega / extravío confirmado"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUnidadBaja(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={isPending}>
                {isPending ? "Registrando..." : "Confirmar baja manual"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(accesorioAjuste)}
        onOpenChange={(open) => !open && setAccesorioAjuste(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <SlidersHorizontal className="size-4" />
              Ajuste manual de stock
            </DialogTitle>
            <DialogDescription>
              Ajuste sobre{" "}
              <span className="font-mono font-semibold text-slate-900">
                {accesorioAjuste?.sku}
              </span>{" "}
              en{" "}
              <span className="font-mono font-semibold text-slate-900">
                {accesorioAjuste?.bodegaCodigo}
              </span>{" "}
              (disponible actual: {accesorioAjuste?.cantidadDisponible}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmarAjuste} className="space-y-4">
            {errorAjuste ? (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {errorAjuste}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="delta-ajuste">
                Variación (+ ingreso / - salida) *
              </Label>
              <Input
                id="delta-ajuste"
                type="number"
                required
                value={deltaAjuste}
                onChange={(e) => setDeltaAjuste(e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="motivo-ajuste">Motivo obligatorio *</Label>
              <Input
                id="motivo-ajuste"
                required
                minLength={5}
                value={motivoAjuste}
                onChange={(e) => setMotivoAjuste(e.target.value)}
                placeholder="Ej. Conteo cíclico de bodega / merma reportada"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAccesorioAjuste(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-slate-900 text-white hover:bg-slate-800"
              >
                {isPending ? "Aplicando..." : "Aplicar ajuste"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
