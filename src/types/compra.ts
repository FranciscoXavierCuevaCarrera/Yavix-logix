
import type { EstadoCompra } from "@/components/shared/estado_chip";

export type Compra = {
  id: string;
  codigo: string;
  proveedorId: string;
  bodegaId: string;
  estado: EstadoCompra;
  total: number;
  fecha: string;
};
