
import type {
  Traslado,
  CrearTrasladoDatos,
} from "@/types/traslado";

import {
  obtenerUnidades,
  cambiarEstadoUnidad,
  trasladarUnidadABodega,
} from "@/lib/services/inventario.service";

import { bodegasMock } from "@/types/bodega";

// MOCK: registros temporales en memoria.
const trasladosMock: Traslado[] = [];
let siguienteTraslado = 1;

export async function obtenerTraslados(): Promise<Traslado[]> {
  return trasladosMock.map((traslado) => ({
    ...traslado,
    series: [...traslado.series],
  }));
}

export async function crearTraslado(
  datos: CrearTrasladoDatos
): Promise<Traslado> {
  const origen = datos.bodegaOrigenId;
  const destino = datos.bodegaDestinoId;

  const series = datos.series.map((serie) =>
    serie.trim().toUpperCase()
  );

  if (!origen || !destino) {
    throw new Error("Debes seleccionar las dos bodegas.");
  }

  if (origen === destino) {
    throw new Error("La bodega de origen y destino deben ser diferentes.");
  }

  if (!bodegasMock.some((bodega) => bodega.id === origen && bodega.activa)) {
    throw new Error("La bodega de origen no existe o está inactiva.");
  }

  if (!bodegasMock.some((bodega) => bodega.id === destino && bodega.activa)) {
    throw new Error("La bodega de destino no existe o está inactiva.");
  }

  if (series.length === 0 || series.some((serie) => !serie)) {
    throw new Error("Debes escanear al menos una unidad.");
  }

  if (new Set(series).size !== series.length) {
    throw new Error("No puedes incluir una misma serie dos veces.");
  }

  const unidades = await obtenerUnidades();

  const unidadesValidadas = series.map((codigo) => {
    const unidad = unidades.find(
      (item) =>
        item.numeroSerie.trim().toUpperCase() === codigo ||
        item.imei?.trim().toUpperCase() === codigo
    );

    if (!unidad) {
      throw new Error(`No existe una unidad con el código ${codigo}.`);
    }

    if (unidad.estado !== "DISPONIBLE") {
      throw new Error(`La unidad ${codigo} no está disponible para traslado.`);
    }

    if (unidad.bodegaId !== origen) {
      throw new Error(`La unidad ${codigo} no pertenece a la bodega de origen.`);
    }

    return unidad;
  });

  // Evitar incluir una misma unidad mediante su serie y su IMEI.
  if (
    new Set(unidadesValidadas.map((unidad) => unidad.id)).size !==
    unidadesValidadas.length
  ) {
    throw new Error("No puedes incluir una misma unidad dos veces.");
  }

  // Marcar las unidades como EN_TRANSITO.
  for (const unidad of unidadesValidadas) {
    await cambiarEstadoUnidad(unidad.id, "EN_TRANSITO");
  }

  const ahora = new Date().toISOString();

  const nuevoTraslado: Traslado = {
    id: `tras-${siguienteTraslado}`,
    codigo: `TRA-${new Date().getFullYear()}-${String(siguienteTraslado).padStart(4, "0")}`,
    bodegaOrigenId: origen,
    bodegaDestinoId: destino,
    series,
    cantidad: series.length,
    estado: "EN_TRANSITO",
    fechaCreacion: ahora,
    fechaRecepcion: null,
  };

  siguienteTraslado += 1;
  trasladosMock.unshift(nuevoTraslado);

  return {
    ...nuevoTraslado,
    series: [...nuevoTraslado.series],
  };
}

export async function recibirTraslado(id: string): Promise<Traslado> {
  const traslado = trasladosMock.find((item) => item.id === id);

  if (!traslado) {
    throw new Error("No se encontró el traslado.");
  }

  if (traslado.estado === "RECIBIDO") {
    throw new Error("Este traslado ya fue recibido anteriormente.");
  }

  const unidades = await obtenerUnidades();

  const unidadesValidadas = traslado.series.map((codigo) => {
    const unidad = unidades.find(
      (item) =>
        item.numeroSerie.trim().toUpperCase() === codigo ||
        item.imei?.trim().toUpperCase() === codigo
    );

    if (!unidad) {
      throw new Error(`No se encontró la unidad ${codigo}.`);
    }

    if (
      unidad.estado !== "EN_TRANSITO" ||
      unidad.bodegaId !== traslado.bodegaOrigenId
    ) {
      throw new Error(
        `La unidad ${codigo} ya no está disponible para recepción.`
      );
    }

    return unidad;
  });

  // Mover las unidades a la bodega de destino y dejarlas disponibles.
  for (const unidad of unidadesValidadas) {
    await trasladarUnidadABodega(
      unidad.id,
      traslado.bodegaDestinoId
    );
  }

  traslado.estado = "RECIBIDO";
  traslado.fechaRecepcion = new Date().toISOString();

  return {
    ...traslado,
    series: [...traslado.series],
  };
}
