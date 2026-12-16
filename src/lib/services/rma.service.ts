import { obtenerUnidades } from "@/lib/services/inventario.service";
import type { CasoRMA, CasoRMAListado } from "@/types/rma";

// MOCK: casos de demostración con los campos definidos en DATABASE.md.
// Cuando exista el backend, estos datos se reemplazarán por consultas a la API.
const casosRmaMock: CasoRMA[] = [
  {
    id: "rma-001",
    codigo: "RMA-2026-0001",
    unidadFisicaId: "uni-001",
    unidadReemplazoId: null,
    proveedorId: "prov-001",
    atendidoPorId: "usuario-001",
    estado: "RECIBIDO_CLIENTE",
    garantiaClienteVigente: true,
    garantiaProveedorVigente: true,
    fallaReportada: "El equipo no enciende.",
    diagnostico: null,
    guiaRetornoProv: null,
    resolucionNotas: null,
    fechaEnvioProveedor: null,
    fechaCierre: null,
    fechaEntregaCliente: null,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "rma-002",
    codigo: "RMA-2026-0002",
    unidadFisicaId: "uni-002",
    unidadReemplazoId: null,
    proveedorId: "prov-001",
    atendidoPorId: "usuario-001",
    estado: "EN_DIAGNOSTICO",
    garantiaClienteVigente: true,
    garantiaProveedorVigente: true,
    fallaReportada: "Falla en la pantalla.",
    diagnostico: "Pendiente de revisión técnica.",
    guiaRetornoProv: null,
    resolucionNotas: null,
    fechaEnvioProveedor: null,
    fechaCierre: null,
    fechaEntregaCliente: null,
    createdAt: "2026-12-02T10:00:00.000Z",
    updatedAt: "2026-12-02T10:00:00.000Z",
  },
  {
    id: "rma-003",
    codigo: "RMA-2026-0003",
    unidadFisicaId: "uni-003",
    unidadReemplazoId: null,
    proveedorId: "prov-002",
    atendidoPorId: "usuario-002",
    estado: "ENVIADO_PROVEEDOR",
    garantiaClienteVigente: false,
    garantiaProveedorVigente: true,
    fallaReportada: "Problemas con la batería.",
    diagnostico: "Se requiere revisión del proveedor.",
    guiaRetornoProv: "GUIA-MOCK-003",
    resolucionNotas: null,
    fechaEnvioProveedor: "2026-12-03T10:00:00.000Z",
    fechaCierre: null,
    fechaEntregaCliente: null,
    createdAt: "2026-12-02T11:00:00.000Z",
    updatedAt: "2026-12-03T10:00:00.000Z",
  },
  {
    id: "rma-004",
    codigo: "RMA-2026-0004",
    unidadFisicaId: "uni-005",
    unidadReemplazoId: null,
    proveedorId: "prov-002",
    atendidoPorId: "usuario-002",
    estado: "RESUELTO_REEMPLAZO",
    garantiaClienteVigente: true,
    garantiaProveedorVigente: true,
    fallaReportada: "El equipo presenta sobrecalentamiento.",
    diagnostico: "Falla confirmada.",
    guiaRetornoProv: null,
    resolucionNotas: "Resuelto mediante reemplazo.",
    fechaEnvioProveedor: "2026-12-04T10:00:00.000Z",
    fechaCierre: "2026-12-06T10:00:00.000Z",
    fechaEntregaCliente: "2026-12-07T10:00:00.000Z",
    createdAt: "2026-12-03T10:00:00.000Z",
    updatedAt: "2026-12-07T10:00:00.000Z",
  },
  {
    id: "rma-005",
    codigo: "RMA-2026-0005",
    unidadFisicaId: "uni-006",
    unidadReemplazoId: null,
    proveedorId: "prov-001",
    atendidoPorId: "usuario-001",
    estado: "RECHAZADO",
    garantiaClienteVigente: false,
    garantiaProveedorVigente: false,
    fallaReportada: "Daño físico en el dispositivo.",
    diagnostico: "Daño físico no cubierto por garantía.",
    guiaRetornoProv: null,
    resolucionNotas: "Caso rechazado.",
    fechaEnvioProveedor: null,
    fechaCierre: "2026-12-08T10:00:00.000Z",
    fechaEntregaCliente: null,
    createdAt: "2026-12-05T10:00:00.000Z",
    updatedAt: "2026-12-08T10:00:00.000Z",
  },
];

export async function obtenerCasosRMA(): Promise<CasoRMAListado[]> {
  const unidades = await obtenerUnidades();

  return casosRmaMock.map((caso) => {
    const unidad = unidades.find(
      (item) => item.id === caso.unidadFisicaId
    );

    return {
      ...caso,
      serie: unidad?.numeroSerie ?? "Serie no disponible",
    };
  });
}
