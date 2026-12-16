export type EstadoTraslado = "EN_TRANSITO" | "RECIBIDO";

export type Traslado = {
  id: string;
  codigo: string;
  bodegaOrigenId: string;
  bodegaDestinoId: string;
  series: string[];
  cantidad: number;
  estado: EstadoTraslado;
  fechaCreacion: string;
  fechaRecepcion: string | null;
};

export type CrearTrasladoDatos = {
  bodegaOrigenId: string;
  bodegaDestinoId: string;
  series: string[];
};