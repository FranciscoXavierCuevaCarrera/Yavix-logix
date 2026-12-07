import type { Proveedor } from "./proveedor-schema";

/**
 * Datos de prueba locales para verificar visualmente el formulario en modo edición.
 * No reemplaza a `src/lib/services`; se mantendrá aislado hasta la integración con la lista.
 */
export const PROVEEDORES_DEMO: readonly Proveedor[] = [
  {
    id: "prov-1",
    ruc: "1790016919001",
    razonSocial: "Importadora Tecnológica Andina S.A.",
    contacto: "María Fernanda López",
    email: "ventas@techandina.ec",
    telefono: "+593 99 452 8810",
    activo: true,
    createdAt: "2026-01-15T10:30:00.000Z",
  },
  {
    id: "prov-2",
    ruc: "0992847153001",
    razonSocial: "Distribuidora Electrónica del Pacífico Cía. Ltda.",
    contacto: null,
    email: "contacto@pacifico-elec.com",
    telefono: null,
    activo: true,
    createdAt: "2026-02-02T14:15:00.000Z",
  },
];

export function obtenerProveedorDemoPorId(id: string): Proveedor | undefined {
  return PROVEEDORES_DEMO.find((proveedor) => proveedor.id === id);
}
