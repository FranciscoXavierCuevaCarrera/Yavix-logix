
import type { Compra, CompraInput } from "@/types/compra";

// MOCK: órdenes de compra de ejemplo en memoria.
// Los datos se pierden al recargar la aplicación.
// Cuando el backend esté listo, se reemplazarán por llamadas a su API.

const comprasMock: Compra[] = [
  {
    id: "comp-001",
    codigo: "OC-2026-0001",
    proveedorId: "prov-001",
    bodegaId: "bod-001",
    estado: "PENDIENTE",
    total: 2450.75,
    fecha: "2026-12-01",
    lineas: [
      { productoId: "prod-001", cantidadOrdenada: 2, cantidadRecibida: 0 },
      { productoId: "prod-005", cantidadOrdenada: 5, cantidadRecibida: 0 },
    ],
  },
  {
    id: "comp-002",
    codigo: "OC-2026-0002",
    proveedorId: "prov-002",
    bodegaId: "bod-002",
    estado: "PARCIAL",
    total: 1875.5,
    fecha: "2026-12-03",
    lineas: [
      { productoId: "prod-002", cantidadOrdenada: 2, cantidadRecibida: 1 },
    ],
  },
  {
    id: "comp-003",
    codigo: "OC-2026-0003",
    proveedorId: "prov-003",
    bodegaId: "bod-001",
    estado: "COMPLETADA",
    total: 3200,
    fecha: "2026-12-05",
    lineas: [
      { productoId: "prod-003", cantidadOrdenada: 4, cantidadRecibida: 4 },
    ],
  },
  {
    id: "comp-004",
    codigo: "OC-2026-0004",
    proveedorId: "prov-004",
    bodegaId: "bod-002",
    estado: "BORRADOR",
    total: 950.25,
    fecha: "2026-12-08",
    lineas: [
      { productoId: "prod-004", cantidadOrdenada: 1, cantidadRecibida: 0 },
    ],
  },
  {
    id: "comp-005",
    codigo: "OC-2026-0005",
    proveedorId: "prov-005",
    bodegaId: "bod-001",
    estado: "CANCELADA",
    total: 1200,
    fecha: "2026-12-10",
    lineas: [
      { productoId: "prod-006", cantidadOrdenada: 3, cantidadRecibida: 0 },
    ],
  },
];

let siguienteConsecutivo = 6;

export async function obtenerCompras(): Promise<Compra[]> {
  return comprasMock.map((compra) => ({
    ...compra,
    lineas: compra.lineas.map((linea) => ({ ...linea })),
  }));
}

export async function crearCompra(datos: CompraInput): Promise<Compra> {
  const nuevaCompra: Compra = {
    id: `comp-${String(siguienteConsecutivo).padStart(3, "0")}`,
    codigo: `OC-2026-${String(siguienteConsecutivo).padStart(4, "0")}`,
    proveedorId: datos.proveedorId,
    bodegaId: datos.bodegaId,
    estado: "PENDIENTE",
    total: 0,
    fecha: new Date().toISOString().slice(0, 10),
    lineas: datos.lineas.map((linea) => ({
      ...linea,
      cantidadRecibida: 0,
    })),
  };

  siguienteConsecutivo += 1;
  comprasMock.push(nuevaCompra);

  return {
    ...nuevaCompra,
    lineas: nuevaCompra.lineas.map((linea) => ({ ...linea })),
  };
}

export async function obtenerCompraPorId(
  id: string
): Promise<Compra | null> {
  const compra = comprasMock.find((item) => item.id === id);

  if (!compra) return null;

  return {
    ...compra,
    lineas: compra.lineas.map((linea) => ({ ...linea })),
  };
}

export async function cancelarCompra(id: string): Promise<Compra> {
  const compra = comprasMock.find((item) => item.id === id);

  if (!compra) {
    throw new Error("Orden de compra no encontrada");
  }

  if (compra.estado !== "BORRADOR" && compra.estado !== "PENDIENTE") {
    throw new Error("Solo se pueden cancelar órdenes en BORRADOR o PENDIENTE");
  }

  compra.estado = "CANCELADA";

  return {
    ...compra,
    lineas: compra.lineas.map((linea) => ({ ...linea })),
  };
}

export async function registrarRecepcionCompra(
  compraId: string,
  cantidad: number,
  productoId?: string
): Promise<Compra> {
  const compra = comprasMock.find((item) => item.id === compraId);

  if (!compra) {
    throw new Error("Orden de compra no encontrada");
  }

  if (compra.estado === "CANCELADA" || compra.estado === "BORRADOR") {
    throw new Error("Esta orden no permite registrar recepciones");
  }

  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new Error("La cantidad debe ser un número entero mayor que cero");
  }

  // Si llega productoId, solo se suma en las líneas de ese producto.
  const lineasAfectadas = productoId
    ? compra.lineas.filter((linea) => linea.productoId === productoId)
    : compra.lineas;

  if (lineasAfectadas.length === 0) {
    throw new Error("El producto no pertenece a esta orden de compra");
  }

  const totalPendiente = lineasAfectadas.reduce(
    (total, linea) =>
      total + (linea.cantidadOrdenada - linea.cantidadRecibida),
    0
  );

  if (cantidad > totalPendiente) {
    throw new Error("La cantidad recibida supera las unidades pendientes");
  }

  let pendiente = cantidad;

  for (const linea of lineasAfectadas) {
    const faltante = linea.cantidadOrdenada - linea.cantidadRecibida;
    const recibido = Math.min(faltante, pendiente);

    linea.cantidadRecibida += recibido;
    pendiente -= recibido;

    if (pendiente === 0) break;
  }

  const todasCompletas = compra.lineas.every(
    (linea) => linea.cantidadRecibida === linea.cantidadOrdenada
  );

  compra.estado = todasCompletas ? "COMPLETADA" : "PARCIAL";

  return {
    ...compra,
    lineas: compra.lineas.map((linea) => ({ ...linea })),
  };
}