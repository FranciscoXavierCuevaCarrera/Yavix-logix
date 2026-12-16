"use client";

import { useEffect, useRef, useState } from "react";
import { BarcodeScannerInput } from "@/components/scanner/barcode-scanner-input";
import {
  obtenerUnidadPorSerie,
  registrarUnidad,
} from "@/lib/services/inventario.service";
import {
  obtenerCompras,
  obtenerCompraPorId,
  registrarRecepcionCompra,
} from "@/lib/services/compras.service";
import { obtenerProductosSinCostos } from "@/lib/services/productos.service";
import { bodegasMock } from "@/types/bodega";
import type { Compra } from "@/types/compra";
import type { ProductoSinCostos } from "@/types/producto";

type Lectura = {
  id: string;
  codigo: string;
  fecha: string;
  producto: string;
  orden: string;
};

export default function RecepcionPage() {
  const [compras, setCompras] = useState<Compra[]>([]);
  const [productos, setProductos] = useState<ProductoSinCostos[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [compraId, setCompraId] = useState("");

  const [lecturas, setLecturas] = useState<Lectura[]>([]);
  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState<"success" | "error" | null>(
    null
  );
  const [destello, setDestello] = useState(false);

  // Evita procesar dos veces el mismo código mientras se consulta.
  const codigosEnProceso = useRef<Set<string>>(new Set());

  useEffect(() => {
    let activo = true;

    async function cargarDatos() {
      try {
        const [datosCompras, datosProductos] = await Promise.all([
          obtenerCompras(),
          obtenerProductosSinCostos(),
        ]);

        if (activo) {
          setCompras(datosCompras);
          setProductos(datosProductos);
        }
      } catch {
        if (activo) {
          setErrorCarga("No se pudieron cargar las órdenes de compra.");
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    }

    cargarDatos();

    return () => {
      activo = false;
    };
  }, []);

  const compraSeleccionada = compras.find((compra) => compra.id === compraId);

  // Se muestran las órdenes que aceptan recepción y la que está elegida.
  const opcionesCompra = compras.filter(
    (compra) =>
      compra.estado === "PENDIENTE" ||
      compra.estado === "PARCIAL" ||
      compra.id === compraId
  );

  const hayPendientes =
    compraSeleccionada !== undefined &&
    (compraSeleccionada.estado === "PENDIENTE" ||
      compraSeleccionada.estado === "PARCIAL") &&
    compraSeleccionada.lineas.some(
      (linea) => linea.cantidadRecibida < linea.cantidadOrdenada
    );

  function nombreProducto(productoId: string) {
    const producto = productos.find((item) => item.id === productoId);
    return producto
      ? `${producto.sku} - ${producto.nombre}`
      : "Producto no encontrado";
  }

  function reproducirSonido(frecuencia: number) {
    const AudioContextClass =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioContextClass) return;

    const audio = new AudioContextClass();
    const oscilador = audio.createOscillator();
    const volumen = audio.createGain();

    oscilador.frequency.value = frecuencia;
    volumen.gain.value = 0.08;

    oscilador.connect(volumen);
    volumen.connect(audio.destination);

    oscilador.start();
    oscilador.stop(audio.currentTime + 0.15);
    oscilador.onended = () => void audio.close();
  }

  function mostrarError(texto: string) {
    setTipoMensaje("error");
    setMensaje(texto);
    reproducirSonido(220);
  }

  async function manejarEscaneo(codigo: string) {
    const codigoLimpio = codigo.trim().toUpperCase();

    if (!codigoLimpio) return;

    if (!compraId) {
      mostrarError("Primero selecciona una orden de compra.");
      return;
    }

    if (codigosEnProceso.current.has(codigoLimpio)) return;

    codigosEnProceso.current.add(codigoLimpio);

    try {
      const duplicadoSesion = lecturas.some(
        (lectura) => lectura.codigo === codigoLimpio
      );

      if (duplicadoSesion) {
        mostrarError(`La serie ${codigoLimpio} ya fue escaneada.`);
        return;
      }

      // Comprueba si la serie o el IMEI ya existe en el inventario.
      const unidadExistente = await obtenerUnidadPorSerie(codigoLimpio);

      if (unidadExistente) {
        mostrarError(`La serie ${codigoLimpio} ya existe en el inventario.`);
        return;
      }

      // Se vuelve a leer la orden para usar las cantidades actuales.
      const compra = await obtenerCompraPorId(compraId);

      if (!compra) {
        throw new Error("No se encontró la orden de compra.");
      }

      if (compra.estado !== "PENDIENTE" && compra.estado !== "PARCIAL") {
        throw new Error("Esta orden ya no permite recepciones.");
      }

      // La unidad se asigna a la primera línea que todavía tiene pendientes.
      const linea = compra.lineas.find(
        (item) => item.cantidadRecibida < item.cantidadOrdenada
      );

      if (!linea) {
        throw new Error("Esta orden no tiene unidades pendientes.");
      }

      await registrarUnidad({
        numeroSerie: codigoLimpio,
        imei: null,
        productoId: linea.productoId,
        bodegaId: compra.bodegaId,
        compraId: compra.id,
      });

      const actualizada = await registrarRecepcionCompra(
        compra.id,
        1,
        linea.productoId
      );

      setCompras(await obtenerCompras());

      const nuevaLectura: Lectura = {
        id: crypto.randomUUID(),
        codigo: codigoLimpio,
        fecha: new Date().toLocaleTimeString("es-EC"),
        producto: nombreProducto(linea.productoId),
        orden: compra.codigo,
      };

      setLecturas((actuales) => [nuevaLectura, ...actuales]);
      setTipoMensaje("success");
      setMensaje(
        actualizada.estado === "COMPLETADA"
          ? `Serie ${codigoLimpio} registrada. La orden ${compra.codigo} quedó completa.`
          : `Serie ${codigoLimpio} registrada correctamente.`
      );
      setDestello(true);
      window.setTimeout(() => setDestello(false), 400);
      reproducirSonido(880);
    } catch (error) {
      mostrarError(
        error instanceof Error
          ? error.message
          : `No se pudo registrar la serie ${codigoLimpio}. Intente nuevamente.`
      );
    } finally {
      codigosEnProceso.current.delete(codigoLimpio);
    }
  }

  if (cargando) {
    return <p className="p-4 text-sm text-slate-600">Cargando recepción...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Recepción</h1>
        <p className="text-sm text-slate-600">
          Registro de unidades mediante escáner, contra una orden de compra.
        </p>
      </div>

      {errorCarga && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {errorCarga}
        </div>
      )}

      <section className="space-y-4 rounded-lg border bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          1. Orden de compra
        </h2>

        <div className="space-y-2">
          <label htmlFor="orden" className="text-sm font-medium">
            Orden de compra a recibir
          </label>
          <select
            id="orden"
            value={compraId}
            onChange={(event) => {
              setCompraId(event.target.value);
              setMensaje("");
              setTipoMensaje(null);
            }}
            className="min-h-11 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value="">Selecciona una orden</option>
            {opcionesCompra.map((compra) => (
              <option key={compra.id} value={compra.id}>
                {compra.codigo} -{" "}
                {bodegasMock.find((bodega) => bodega.id === compra.bodegaId)
                  ?.nombre ?? compra.bodegaId}{" "}
                ({compra.estado})
              </option>
            ))}
          </select>

          {opcionesCompra.length === 0 && (
            <p className="text-sm text-slate-500">
              No hay órdenes pendientes de recepción. Crea una en Compras.
            </p>
          )}
        </div>

        {compraSeleccionada && (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="p-3">Producto</th>
                  <th className="p-3 text-right">Ordenadas</th>
                  <th className="p-3 text-right">Recibidas</th>
                  <th className="p-3 text-right">Pendientes</th>
                </tr>
              </thead>
              <tbody>
                {compraSeleccionada.lineas.map((linea, indice) => (
                  <tr
                    key={`${linea.productoId}-${indice}`}
                    className="border-t"
                  >
                    <td className="p-3">{nombreProducto(linea.productoId)}</td>
                    <td className="p-3 text-right tabular-nums">
                      {linea.cantidadOrdenada}
                    </td>
                    <td className="p-3 text-right tabular-nums">
                      {linea.cantidadRecibida}
                    </td>
                    <td className="p-3 text-right tabular-nums">
                      {linea.cantidadOrdenada - linea.cantidadRecibida}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section
        className={`space-y-4 rounded-lg border bg-white p-6 shadow-sm transition-colors ${
          destello ? "border-green-400 bg-green-50" : ""
        }`}
      >
        <h2 className="text-lg font-semibold text-slate-900">
          2. Escanear unidad
        </h2>

        <BarcodeScannerInput
          onScan={manejarEscaneo}
          disabled={!hayPendientes}
          placeholder="Escanee el número de serie y presione Enter"
        />

        {!compraId && (
          <p className="text-sm text-amber-700">
            Primero selecciona una orden de compra.
          </p>
        )}

        {compraId && !hayPendientes && (
          <p className="text-sm text-slate-600">
            Esta orden no tiene unidades pendientes por recibir.
          </p>
        )}

        {mensaje && (
          <div
            role={tipoMensaje === "error" ? "alert" : "status"}
            aria-live={tipoMensaje === "error" ? "assertive" : "polite"}
            className={`rounded-md border p-3 text-sm ${
              tipoMensaje === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {mensaje}
          </div>
        )}
      </section>

      <section className="rounded-lg border bg-white shadow-sm">
        <div className="flex items-center justify-between border-b p-4">
          <h2 className="font-semibold text-slate-900">Unidades recibidas</h2>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium tabular-nums">
            {lecturas.length}
          </span>
        </div>

        {lecturas.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            Todavía no se han escaneado unidades.
          </p>
        ) : (
          <div className="divide-y">
            {lecturas.map((lectura) => (
              <div
                key={lectura.id}
                className="flex items-center justify-between gap-4 p-4"
              >
                <div>
                  <p className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                    {lectura.codigo}
                  </p>
                  <p className="text-xs text-slate-500">
                    {lectura.producto} ·{" "}
                    <span className="font-mono tabular-nums">
                      {lectura.orden}
                    </span>{" "}
                    · {lectura.fecha}
                  </p>
                </div>

                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
                  Recibida
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}