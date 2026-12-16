import type { EstadoRma } from "@/components/shared/estado_chip";

export type CasoRMA = {
  id: string;
  codigo: string;
  unidadFisicaId: string;
  unidadReemplazoId: string | null;
  proveedorId: string;
  atendidoPorId: string;
  estado: EstadoRma;
  garantiaClienteVigente: boolean;
  garantiaProveedorVigente: boolean;
  fallaReportada: string;
  diagnostico: string | null;
  guiaRetornoProv: string | null;
  resolucionNotas: string | null;
  fechaEnvioProveedor: string | null;
  fechaCierre: string | null;
  fechaEntregaCliente: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CasoRMAListado = CasoRMA & {
  serie: string;
};
