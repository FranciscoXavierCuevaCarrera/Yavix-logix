"use client";

import type { EstadoRMA } from "@prisma/client";
import {
  Eye,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  buscarUnidadGarantiaAction,
  crearCasoRmaAction,
  enviarProveedorRmaAction,
  rechazarRmaAction,
  registrarDiagnosticoRmaAction,
  resolverRmaNotaCreditoAction,
  resolverRmaReemplazoAction,
  type UnidadGarantiaLookup,
} from "@/actions/rma.actions";
import { EstadoRMABadge, EstadoUnidadBadge } from "@/components/badges";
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

export interface RmaCasoRow {
  id: string;
  codigo: string;
  estado: EstadoRMA;
  numeroSerie: string;
  sku: string;
  productoNombre: string;
  serieReemplazo: string | null;
  proveedorNombre: string;
  atendidoPorNombre: string;
  garantiaClienteVigente: boolean;
  garantiaProveedorVigente: boolean;
  fallaReportada: string;
  diagnostico: string | null;
  guiaRetornoProv: string | null;
  resolucionNotas: string | null;
  fechaEnvioProveedor: string | null;
  fechaCierre: string | null;
  fechaEntregaCliente: string | null;
  createdAt: string;
}

type ModalAccionTipo =
  | "DIAGNOSTICO"
  | "PROVEEDOR"
  | "RECHAZAR"
  | "NOTA_CREDITO"
  | "REEMPLAZO";

export default function RmaClient({
  casos,
  canEdit,
}: {
  casos: RmaCasoRow[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filtroEstado, setFiltroEstado] = useState<string>("TODOS");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Búsqueda de unidad para apertura de RMA
  const [codigoLookup, setCodigoLookup] = useState("");
  const [unidadConsultada, setUnidadConsultada] =
    useState<UnidadGarantiaLookup | null>(null);
  const [errorLookup, setErrorLookup] = useState<string | null>(null);
  const [fallaReportada, setFallaReportada] = useState("");

  // Modal de gestión de caso
  const [casoModal, setCasoModal] = useState<{
    caso: RmaCasoRow;
    tipo: ModalAccionTipo;
  } | null>(null);
  const [textoAccion, setTextoAccion] = useState("");
  const [codigoReemplazo, setCodigoReemplazo] = useState("");
  const [devolverCliente, setDevolverCliente] = useState(true);
  const [errorModal, setErrorModal] = useState<string | null>(null);

  const casosFiltrados = useMemo(
    () =>
      filtroEstado === "TODOS"
        ? casos
        : casos.filter((c) => c.estado === filtroEstado),
    [casos, filtroEstado]
  );

  function handleBuscarUnidad(codigo: string) {
    const limpio = codigo.trim().toUpperCase();
    if (!limpio) return;
    setCodigoLookup(limpio);
    setErrorLookup(null);
    setUnidadConsultada(null);

    startTransition(async () => {
      const res = await buscarUnidadGarantiaAction({ codigo: limpio });
      if (!res.ok) {
        setErrorLookup(res.error);
        return;
      }
      setUnidadConsultada(res.data);
    });
  }

  function handleCrearCaso(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!unidadConsultada) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await crearCasoRmaAction({
        unidadFisicaId: unidadConsultada.id,
        fallaReportada,
      });

      if (!res.ok) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setUnidadConsultada(null);
      setCodigoLookup("");
      setFallaReportada("");
      setFeedback({
        type: "success",
        text: res.message ?? "Caso RMA abierto.",
      });
      router.refresh();
    });
  }

  function abrirModal(caso: RmaCasoRow, tipo: ModalAccionTipo) {
    setCasoModal({ caso, tipo });
    setTextoAccion("");
    setCodigoReemplazo("");
    setDevolverCliente(true);
    setErrorModal(null);
  }

  function handleSubmitModal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!casoModal) return;
    setErrorModal(null);

    startTransition(async () => {
      const { caso, tipo } = casoModal;
      let res;

      if (tipo === "DIAGNOSTICO") {
        res = await registrarDiagnosticoRmaAction({
          casoId: caso.id,
          diagnostico: textoAccion,
        });
      } else if (tipo === "PROVEEDOR") {
        res = await enviarProveedorRmaAction({
          casoId: caso.id,
          guiaRetornoProv: textoAccion,
        });
      } else if (tipo === "RECHAZAR") {
        res = await rechazarRmaAction({
          casoId: caso.id,
          resolucionNotas: textoAccion,
          devolverAlCliente: devolverCliente,
        });
      } else if (tipo === "NOTA_CREDITO") {
        res = await resolverRmaNotaCreditoAction({
          casoId: caso.id,
          resolucionNotas: textoAccion,
        });
      } else {
        res = await resolverRmaReemplazoAction({
          casoId: caso.id,
          codigoReemplazo,
          resolucionNotas: textoAccion,
        });
      }

      if (!res.ok) {
        setErrorModal(res.error);
        return;
      }

      setCasoModal(null);
      setFeedback({
        type: "success",
        text: res.message ?? "Caso RMA actualizado.",
      });
      router.refresh();
    });
  }

  const enProceso = casos.filter(
    (c) =>
      c.estado === "RECIBIDO_CLIENTE" ||
      c.estado === "EN_DIAGNOSTICO" ||
      c.estado === "ENVIADO_PROVEEDOR"
  ).length;
  const resueltos = casos.filter(
    (c) =>
      c.estado === "RESUELTO_REEMPLAZO" || c.estado === "RESUELTO_NOTA_CREDITO"
  ).length;

  const columnas: Columna<RmaCasoRow>[] = [
    {
      clave: "codigo",
      titulo: "Código RMA",
      esCodigo: true,
      render: (c) => c.codigo,
    },
    {
      clave: "serie",
      titulo: "Unidad / SKU",
      render: (c) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
            {c.numeroSerie}
          </p>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            {c.sku}
          </p>
        </div>
      ),
    },
    {
      clave: "proveedor",
      titulo: "Proveedor",
      render: (c) => c.proveedorNombre,
    },
    {
      clave: "garantias",
      titulo: "Garantías (Cli / Prov)",
      render: (c) => (
        <div className="flex flex-wrap gap-1 text-xs">
          <span
            className={
              c.garantiaClienteVigente
                ? "rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800"
                : "rounded-full bg-rose-100 px-2 py-0.5 font-medium text-rose-800"
            }
          >
            Cli: {c.garantiaClienteVigente ? "Sí" : "No"}
          </span>
          <span
            className={
              c.garantiaProveedorVigente
                ? "rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800"
                : "rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700"
            }
          >
            Prov: {c.garantiaProveedorVigente ? "Sí" : "No"}
          </span>
        </div>
      ),
    },
    {
      clave: "estado",
      titulo: "Estado",
      render: (c) => <EstadoRMABadge estado={c.estado} />,
    },
    {
      clave: "falla",
      titulo: "Falla / Notas",
      render: (c) => (
        <div className="max-w-xs space-y-0.5 text-xs">
          <p className="text-slate-900">{c.fallaReportada}</p>
          {c.diagnostico ? (
            <p className="text-slate-500">Diag: {c.diagnostico}</p>
          ) : null}
          {c.serieReemplazo ? (
            <p className="font-mono text-emerald-700 tabular-nums">
              Reemplazo: {c.serieReemplazo}
            </p>
          ) : null}
        </div>
      ),
    },
    ...(canEdit
      ? [
          {
            clave: "acciones",
            titulo: "Acciones",
            alinearDerecha: true,
            render: (c: RmaCasoRow) => (
              <div className="flex flex-wrap justify-end gap-1.5">
                {c.estado === "RECIBIDO_CLIENTE" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => abrirModal(c, "DIAGNOSTICO")}
                    className="gap-1"
                  >
                    <Wrench className="size-3.5" />
                    Diagnosticar
                  </Button>
                ) : null}

                {(c.estado === "RECIBIDO_CLIENTE" ||
                  c.estado === "EN_DIAGNOSTICO") ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => abrirModal(c, "PROVEEDOR")}
                      className="gap-1 border-purple-200 text-purple-700 hover:bg-purple-50"
                    >
                      <Send className="size-3.5" />
                      A proveedor
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => abrirModal(c, "RECHAZAR")}
                      className="border-rose-200 text-rose-700 hover:bg-rose-50"
                    >
                      Rechazar
                    </Button>
                  </>
                ) : null}

                {(c.estado === "EN_DIAGNOSTICO" ||
                  c.estado === "ENVIADO_PROVEEDOR") ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={() => abrirModal(c, "REEMPLAZO")}
                      className="bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      Reemplazo
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => abrirModal(c, "NOTA_CREDITO")}
                      className="border-teal-200 text-teal-800 hover:bg-teal-50"
                    >
                      Nota crédito
                    </Button>
                  </>
                ) : null}
              </div>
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
            <RotateCcw className="size-4 text-slate-700" />
            Postventa y Garantías
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Gestión de RMA
          </h1>
          <p className="text-sm text-slate-600">
            Validación de vigencia de garantía, diagnóstico, retorno a proveedor y resolución en PostgreSQL.
          </p>
        </div>

        {!canEdit ? (
          <span className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-800">
            <Eye className="size-4" />
            Modo solo lectura (GERENTE)
          </span>
        ) : null}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Total de casos</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {casos.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">En proceso</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {enProceso}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Resueltos</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {resueltos}
          </p>
        </div>
      </div>

      {canEdit ? (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900">
              Abrir nuevo caso RMA (Validación de Garantía)
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex-1">
              <BarcodeScannerInput
                onScan={handleBuscarUnidad}
                disabled={isPending}
                placeholder="Escanea serie o IMEI del equipo recibido del cliente..."
              />
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleBuscarUnidad(codigoLookup);
              }}
              className="flex gap-2"
            >
              <Input
                value={codigoLookup}
                onChange={(e) => setCodigoLookup(e.target.value.toUpperCase())}
                placeholder="Serie / IMEI..."
                className="h-12 w-52 font-mono uppercase tabular-nums"
              />
              <Button
                type="submit"
                disabled={isPending}
                className="h-12 gap-2 bg-slate-900 px-4 text-white hover:bg-slate-800"
              >
                <Search className="size-4" />
                Consultar
              </Button>
            </form>
          </div>

          {errorLookup ? (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {errorLookup}
            </div>
          ) : null}

          {unidadConsultada ? (
            <form
              onSubmit={handleCrearCaso}
              className="space-y-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {unidadConsultada.numeroSerie}
                  </p>
                  <p className="text-sm text-slate-600">
                    <span className="font-mono">{unidadConsultada.sku}</span> —{" "}
                    {unidadConsultada.productoNombre}
                  </p>
                </div>
                <EstadoUnidadBadge estado={unidadConsultada.estado} />
              </div>

              <div className="grid gap-3 border-t border-slate-200 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-slate-500">Cliente / Pedido</p>
                  <p className="font-medium text-slate-900">
                    {unidadConsultada.clienteNombre ?? "—"} (
                    <span className="font-mono">
                      {unidadConsultada.pedidoCodigo ?? "—"}
                    </span>
                    )
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Proveedor</p>
                  <p className="font-medium text-slate-900">
                    {unidadConsultada.proveedorNombre}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Garantía Cliente</p>
                  <p
                    className={
                      unidadConsultada.garantiaClienteVigente
                        ? "font-semibold text-emerald-700"
                        : "font-semibold text-rose-700"
                    }
                  >
                    {unidadConsultada.garantiaClienteVigente
                      ? "Vigente"
                      : "Expirada / Sin registro"}
                    {unidadConsultada.fechaFinGarantiaCliente
                      ? ` (hasta ${new Date(
                          unidadConsultada.fechaFinGarantiaCliente
                        ).toLocaleDateString("es-EC")})`
                      : ""}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Garantía Proveedor</p>
                  <p
                    className={
                      unidadConsultada.garantiaProveedorVigente
                        ? "font-semibold text-emerald-700"
                        : "font-semibold text-slate-600"
                    }
                  >
                    {unidadConsultada.garantiaProveedorVigente
                      ? "Vigente"
                      : "Expirada"}
                  </p>
                </div>
              </div>

              {unidadConsultada.tieneCasoAbierto ? (
                <p className="text-sm font-medium text-rose-700">
                  Esta unidad ya tiene un caso RMA activo.
                </p>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="falla-rma">Falla reportada *</Label>
                    <Input
                      id="falla-rma"
                      required
                      minLength={5}
                      disabled={isPending}
                      value={fallaReportada}
                      onChange={(e) => setFallaReportada(e.target.value)}
                      placeholder="Describe la falla reportada por el cliente..."
                      className="min-h-11 bg-white"
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={isPending}
                      className="min-h-11 bg-indigo-600 px-5 text-white hover:bg-indigo-700"
                    >
                      {isPending ? "Abriendo caso..." : "Abrir caso RMA"}
                    </Button>
                  </div>
                </>
              )}
            </form>
          ) : null}
        </section>
      ) : null}

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Casos RMA ({casosFiltrados.length})
          </h2>

          <select
            aria-label="Filtrar casos por estado"
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="min-h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="RECIBIDO_CLIENTE">Recibido del cliente</option>
            <option value="EN_DIAGNOSTICO">En diagnóstico</option>
            <option value="ENVIADO_PROVEEDOR">Enviado al proveedor</option>
            <option value="RESUELTO_REEMPLAZO">Resuelto por reemplazo</option>
            <option value="RESUELTO_NOTA_CREDITO">Resuelto nota crédito</option>
            <option value="RECHAZADO">Rechazado</option>
          </select>
        </div>

        {casosFiltrados.length === 0 ? (
          <EstadoVacio
            titulo="No hay casos RMA registrados"
            descripcion="Los casos ingresados desde Postventa aparecerán aquí."
          />
        ) : (
          <DataTable
            columnas={columnas}
            datos={casosFiltrados}
            textoBusqueda={(c) =>
              `${c.codigo} ${c.numeroSerie} ${c.sku} ${c.proveedorNombre} ${c.fallaReportada}`
            }
            placeholderBusqueda="Buscar por código RMA, serie, SKU, proveedor o falla..."
          />
        )}
      </section>

      <Dialog
        open={Boolean(casoModal)}
        onOpenChange={(open) => !open && setCasoModal(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {casoModal?.tipo === "DIAGNOSTICO"
                ? "Registrar diagnóstico"
                : casoModal?.tipo === "PROVEEDOR"
                  ? "Enviar a proveedor"
                  : casoModal?.tipo === "RECHAZAR"
                    ? "Rechazar caso RMA"
                    : casoModal?.tipo === "NOTA_CREDITO"
                      ? "Cerrar con nota de crédito"
                      : "Resolver con reemplazo"}{" "}
              <span className="font-mono">{casoModal?.caso.codigo}</span>
            </DialogTitle>
            <DialogDescription>
              Unidad{" "}
              <span className="font-mono font-semibold">
                {casoModal?.caso.numeroSerie}
              </span>{" "}
              ({casoModal?.caso.sku})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitModal} className="space-y-4">
            {errorModal ? (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                {errorModal}
              </div>
            ) : null}

            {casoModal?.tipo === "REEMPLAZO" ? (
              <div className="space-y-1.5">
                <Label htmlFor="rma-reemp">
                  Serie / IMEI de reemplazo (en estado DISPONIBLE) *
                </Label>
                <Input
                  id="rma-reemp"
                  required
                  value={codigoReemplazo}
                  onChange={(e) =>
                    setCodigoReemplazo(e.target.value.toUpperCase())
                  }
                  placeholder="Escanea o ingresa la serie nueva..."
                  className="font-mono uppercase tabular-nums"
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="rma-texto">
                {casoModal?.tipo === "DIAGNOSTICO"
                  ? "Diagnóstico técnico *"
                  : casoModal?.tipo === "PROVEEDOR"
                    ? "Número de guía de retorno al proveedor *"
                    : "Notas / motivo de resolución *"}
              </Label>
              <Input
                id="rma-texto"
                required
                value={textoAccion}
                onChange={(e) => setTextoAccion(e.target.value)}
                placeholder={
                  casoModal?.tipo === "PROVEEDOR"
                    ? "GUIA-PROV-2026-01"
                    : "Ingresa el detalle operativo..."
                }
              />
            </div>

            {casoModal?.tipo === "RECHAZAR" ? (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={devolverCliente}
                  onChange={(e) => setDevolverCliente(e.target.checked)}
                />
                Marcar equipo como DEVUELTO_CLIENTE inmediatamente
              </label>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCasoModal(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-slate-900 text-white hover:bg-slate-800"
              >
                {isPending ? "Guardando..." : "Confirmar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
