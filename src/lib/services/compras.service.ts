
import type { Compra } from "@/types/compra";

// MOCK: órdenes de compra de ejemplo.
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
  },
  {
    id: "comp-002",
    codigo: "OC-2026-0002",
    proveedorId: "prov-002",
    bodegaId: "bod-002",
    estado: "PARCIAL",
    total: 1875.5,
    fecha: "2026-12-03",
  },
  {
    id: "comp-003",
    codigo: "OC-2026-0003",
    proveedorId: "prov-003",
    bodegaId: "bod-001",
    estado: "COMPLETADA",
    total: 3200,
    fecha: "2026-12-05",
  },
  {
    id: "comp-004",
    codigo: "OC-2026-0004",
    proveedorId: "prov-004",
    bodegaId: "bod-002",
    estado: "BORRADOR",
    total: 950.25,
    fecha: "2026-12-08",
  },
  {
    id: "comp-005",
    codigo: "OC-2026-0005",
    proveedorId: "prov-005",
    bodegaId: "bod-001",
    estado: "CANCELADA",
    total: 1200,
    fecha: "2026-12-10",
  },
];

export async function obtenerCompras(): Promise<Compra[]> {
  return comprasMock.map((compra) => ({ ...compra }));
}