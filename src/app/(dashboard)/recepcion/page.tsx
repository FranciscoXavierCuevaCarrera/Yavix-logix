
"use client";

import { useRef, useState } from "react";
import { BarcodeScannerInput } from "@/components/scanner/barcode-scanner-input";
import { obtenerUnidadPorSerie } from "@/lib/services/inventario.service";

type Lectura = {
  id: string;
  codigo: string;
  fecha: string;
};

export default function RecepcionPage() {
  const [lecturas, setLecturas] = useState<Lectura[]>([]);
  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState<"success" | "error" | null>(null);
  const [destello, setDestello] = useState(false);

  // Evita procesar dos veces el mismo código mientras se consulta.
  const codigosEnProceso = useRef<Set<string>>(new Set());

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

  async function manejarEscaneo(codigo: string) {
    const codigoLimpio = codigo.trim().toUpperCase();

    if (!codigoLimpio) return;

    if (codigosEnProceso.current.has(codigoLimpio)) return;

    codigosEnProceso.current.add(codigoLimpio);

    try {
      const duplicadoSesion = lecturas.some(
        (lectura) => lectura.codigo === codigoLimpio
      );

      if (duplicadoSesion) {
        setTipoMensaje("error");
        setMensaje(`La serie ${codigoLimpio} ya fue escaneada.`);
        reproducirSonido(220);
        return;
      }

      // Comprueba si la serie o el IMEI ya existe en el inventario.
      const unidadExistente = await obtenerUnidadPorSerie(codigoLimpio);

      if (unidadExistente) {
        setTipoMensaje("error");
        setMensaje(`La serie ${codigoLimpio} ya existe en el inventario.`);
        reproducirSonido(220);
        return;
      }

      const nuevaLectura: Lectura = {
        id: crypto.randomUUID(),
        codigo: codigoLimpio,
        fecha: new Date().toLocaleTimeString("es-EC"),
      };

      setLecturas((actuales) => [nuevaLectura, ...actuales]);
      setTipoMensaje("success");
      setMensaje(`Serie ${codigoLimpio} registrada correctamente.`);
      setDestello(true);
      window.setTimeout(() => setDestello(false), 400);
      reproducirSonido(880);
    } catch {
      setTipoMensaje("error");
      setMensaje(`No se pudo verificar la serie ${codigoLimpio}. Intente nuevamente.`);
      reproducirSonido(220);
    } finally {
      codigosEnProceso.current.delete(codigoLimpio);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Recepción
        </h1>
        <p className="text-sm text-slate-600">
          Registro de unidades mediante escáner.
        </p>
      </div>

      <section
        className={`rounded-lg border bg-white p-6 shadow-sm space-y-4 transition-colors ${
          destello ? "border-green-400 bg-green-50" : ""
        }`}
      >
        <h2 className="text-lg font-semibold text-slate-900">
          Escanear unidad
        </h2>

        <BarcodeScannerInput
          onScan={manejarEscaneo}
          placeholder="Escanee el número de serie y presione Enter"
        />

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
          <h2 className="font-semibold text-slate-900">
            Unidades recibidas
          </h2>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium">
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
                  <p className="font-mono text-sm font-medium text-slate-900">
                    {lectura.codigo}
                  </p>
                  <p className="text-xs text-slate-500">
                    Registrada a las {lectura.fecha}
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
