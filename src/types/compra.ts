
import type { EstadoCompra } from "@/components/shared/estado_chip";

export type LineaCompra = {
  productoId: string;
  cantidadOrdenada: number;
  cantidadRecibida: number;
};

export type Compra = {
  id: string;
  codigo: string;
  proveedorId: string;
  bodegaId: string;
  estado: EstadoCompra;
  total: number;
  fecha: string;
  lineas: LineaCompra[];
};

export type CompraInput = {
  proveedorId: string;
  bodegaId: string;
  lineas: {
    productoId: string;
    cantidadOrdenada: number;
  }[];
};
