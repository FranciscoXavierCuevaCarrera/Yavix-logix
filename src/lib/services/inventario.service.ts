
import type {
  UnidadFisica,
  EstadoUnidad,
} from "@/types/unidad-fisica";
import { obtenerProductoPorId } from "@/lib/services/productos.service";
import { bodegasMock } from "@/types/bodega";

// MOCK: datos de ejemplo en memoria.
// Se reemplazarán por llamadas al backend cuando esté disponible.
const unidadesMock: UnidadFisica[] = [
  {
    id: "uni-001",
    productoId: "prod-001",
    numeroSerie: "SN-A1B2C3D4E5",
    imei: "356938035643809",
    compraId: null,
    estado: "DISPONIBLE",
    bodegaId: "bod-001",
    ubicacionId: "UIO-01-A-03",
    fechaIngreso: "2026-11-10",
    fechaFinGarantia: null,
    costoAdquisicion: 680,
  },
  {
    id: "uni-002",
    productoId: "prod-001",
    numeroSerie: "SN-F6G7H8I9J0",
    imei: "356938035643817",
    compraId: null,
    estado: "DISPONIBLE",
    bodegaId: "bod-001",
    ubicacionId: "UIO-01-A-03",
    fechaIngreso: "2026-11-10",
    fechaFinGarantia: null,
    costoAdquisicion: 680,
  },
  {
    id: "uni-003",
    productoId: "prod-002",
    numeroSerie: "SN-K1L2M3N4O5",
    imei: null,
    compraId: null,
    estado: "RESERVADO",
    bodegaId: "bod-001",
    ubicacionId: "UIO-01-B-01",
    fechaIngreso: "2026-11-12",
    fechaFinGarantia: null,
    costoAdquisicion: 880,
  },
  {
    id: "uni-004",
    productoId: "prod-002",
    numeroSerie: "SN-P6Q7R8S9T0",
    imei: null,
    compraId: null,
    estado: "EN_TRANSITO",
    bodegaId: "bod-002",
    ubicacionId: null,
    fechaIngreso: null,
    fechaFinGarantia: null,
    costoAdquisicion: 880,
  },
  {
    id: "uni-005",
    productoId: "prod-003",
    numeroSerie: "SN-U1V2W3X4Y5",
    imei: "356938035644021",
    compraId: null,
    estado: "DESPACHADO",
    bodegaId: "bod-002",
    ubicacionId: null,
    fechaIngreso: "2026-10-02",
    fechaFinGarantia: "2027-12-01",
    costoAdquisicion: 340,
  },
  {
    id: "uni-006",
    productoId: "prod-003",
    numeroSerie: "SN-Z6A7B8C9D0",
    imei: "356938035644039",
    compraId: null,
    estado: "EN_RMA_CLIENTE",
    bodegaId: "bod-002",
    ubicacionId: "GYE-01-C-02",
    fechaIngreso: "2026-09-15",
    fechaFinGarantia: "2027-09-15",
    costoAdquisicion: 340,
  },
  {
    id: "uni-007",
    productoId: "prod-001",
    numeroSerie: "SN-E1F2G3H4I5",
    imei: "356938035644047",
    compraId: null,
    estado: "EN_RMA_PROVEEDOR",
    bodegaId: "bod-001",
    ubicacionId: null,
    fechaIngreso: "2026-08-20",
    fechaFinGarantia: "2027-08-20",
    costoAdquisicion: 680,
  },
  {
    id: "uni-008",
    productoId: "prod-002",
    numeroSerie: "SN-J6K7L8M9N0",
    imei: null,
    compraId: null,
    estado: "BAJA",
    bodegaId: "bod-001",
    ubicacionId: null,
    fechaIngreso: "2026-07-05",
    fechaFinGarantia: null,
    costoAdquisicion: 880,
  },
];

let siguienteConsecutivo = 9;

type RegistrarUnidadDatos = {
  numeroSerie: string;
  imei: string | null;
  productoId: string;
  bodegaId: string;
  compraId: string;
};

export async function registrarUnidad(
  datos: RegistrarUnidadDatos
): Promise<UnidadFisica> {
  const numeroSerie = datos.numeroSerie.trim();

  if (!numeroSerie) {
    throw new Error("El número de serie es obligatorio");
  }

  const duplicada = unidadesMock.some(
    (unidad) =>
      unidad.numeroSerie === numeroSerie ||
      (datos.imei !== null && unidad.imei === datos.imei)
  );

  if (duplicada) {
    throw new Error("La serie o el IMEI ya está registrado");
  }

  const producto = await obtenerProductoPorId(datos.productoId);

  if (!producto || !producto.activo) {
    throw new Error("El producto no existe o está inactivo");
  }

  if (!bodegasMock.some(
    (bodega) => bodega.id === datos.bodegaId && bodega.activa
  )) {
    throw new Error("La bodega no existe o está inactiva");
  }

  const nuevaUnidad: UnidadFisica = {
    id: `uni-${String(siguienteConsecutivo).padStart(3, "0")}`,
    productoId: datos.productoId,
    numeroSerie,
    imei: datos.imei?.trim() || null,
    compraId: datos.compraId,
    estado: "DISPONIBLE",
    bodegaId: datos.bodegaId,
    ubicacionId: null,
    fechaIngreso: new Date().toISOString().slice(0, 10),
    fechaFinGarantia: null,
    costoAdquisicion: producto.costoPromedio,
  };

  siguienteConsecutivo += 1;
  unidadesMock.push(nuevaUnidad);

  return { ...nuevaUnidad };
}

export async function obtenerUnidades(): Promise<UnidadFisica[]> {
  return unidadesMock.map((unidad) => ({ ...unidad }));
}

export async function obtenerUnidadPorSerie(
  codigo: string
): Promise<UnidadFisica | null> {
  const encontrada = unidadesMock.find(
    (unidad) => unidad.numeroSerie === codigo || unidad.imei === codigo
  );

  return encontrada ? { ...encontrada } : null;
}

export async function cambiarEstadoUnidad(
  id: string,
  estado: EstadoUnidad
): Promise<UnidadFisica> {
  const indice = unidadesMock.findIndex((unidad) => unidad.id === id);

  if (indice === -1) {
    throw new Error("Unidad no encontrada");
  }

  unidadesMock[indice] = {
    ...unidadesMock[indice],
    estado,
  };

  return { ...unidadesMock[indice] };
}

export async function despacharUnidades(
  codigos: string[],
  productoId: string
): Promise<UnidadFisica[]> {
  if (codigos.length === 0) {
    throw new Error("Debes escanear al menos una unidad.");
  }

  const unidadesEscaneadas = new Set<string>();

  for (const codigo of codigos) {
    const unidad = unidadesMock.find(
      (item) => item.numeroSerie === codigo || item.imei === codigo
    );

    if (!unidad) {
      throw new Error(`No existe una unidad con el código ${codigo}.`);
    }

    if (unidadesEscaneadas.has(unidad.id)) {
      throw new Error("No puedes escanear una misma unidad dos veces.");
    }

    unidadesEscaneadas.add(unidad.id);
  }

  const unidadesEncontradas = codigos.map((codigo) => {
    const unidad = unidadesMock.find(
      (item) => item.numeroSerie === codigo || item.imei === codigo
    );

    if (!unidad) {
      throw new Error(`No existe una unidad con el código ${codigo}.`);
    }

    if (unidad.productoId !== productoId) {
      throw new Error(`La unidad ${codigo} no pertenece al producto del pedido.`);
    }

    if (unidad.estado !== "DISPONIBLE") {
      throw new Error(`La unidad ${codigo} no está disponible para despacho.`);
    }

    return unidad;
  });

  unidadesEncontradas.forEach((unidad) => {
    unidad.estado = "DESPACHADO";
  });

  return unidadesEncontradas.map((unidad) => ({ ...unidad }));
}

export async function trasladarUnidadABodega(
  id: string,
  bodegaDestinoId: string
): Promise<UnidadFisica> {
  const unidad = unidadesMock.find((item) => item.id === id);

  if (!unidad) {
    throw new Error("Unidad no encontrada.");
  }

  const bodega = bodegasMock.find(
    (item) => item.id === bodegaDestinoId && item.activa
  );

  if (!bodega) {
    throw new Error("La bodega de destino no existe o está inactiva.");
  }

  if (unidad.estado !== "EN_TRANSITO") {
    throw new Error("La unidad no está en tránsito.");
  }

  unidad.bodegaId = bodegaDestinoId;
  unidad.ubicacionId = null;
  unidad.estado = "DISPONIBLE";

  return { ...unidad };
}
