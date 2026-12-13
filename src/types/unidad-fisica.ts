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
  estado: EstadoUnidad;
  bodegaId: string;
  ubicacionId: string | null;
  fechaIngreso: string | null;
  fechaFinGarantia: string | null;
  costoAdquisicion?: number;
};