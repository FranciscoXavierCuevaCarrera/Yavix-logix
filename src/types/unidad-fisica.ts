export type EstadoUnidad =
  | "EN_TRANSITO"
  | "DISPONIBLE"
  | "RESERVADO"
  | "DESPACHADO"
  | "EN_RMA_CLIENTE"
  | "EN_RMA_PROVEEDOR"
  | "BAJA";

export type UnidadFisica = {
  id: string;
  productoId: string;
  numeroSerie: string;
  imei: string | null;
  compraId: string | null;
  pedidoVentaId?: string | null;
  estado: EstadoUnidad;
  bodegaId: string;
  ubicacionId: string | null;
  fechaIngreso: string | null;
  fechaFinGarantia: string | null;
  costoAdquisicion?: number;
};

export type UnidadDespacho = Omit<UnidadFisica, "costoAdquisicion">;

export type StockAccesorio = {
  id: string;
  productoId: string;
  bodegaId: string;
  cantidadDisponible: number;
  cantidadReservada: number;
};