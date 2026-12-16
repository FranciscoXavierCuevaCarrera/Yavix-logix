import type { Proveedor, ProveedorInput } from "@/types/proveedor";

// MOCK: datos de prueba para el servicio de proveedores.
// Cuando el backend esté listo, se reemplazan por llamadas a su API.
const proveedoresMock: Proveedor[] = [
  {
    id: "prov-001",
    ruc: "1792458312001",
    razonSocial: "Importadora Andina Tech S.A.",
    contacto: "Carlos Mendoza",
    email: "ventas@andinatech.ec",
    telefono: "0998123456",
    activo: true,
  },
  {
    id: "prov-002",
    ruc: "0993124785001",
    razonSocial: "Distribuidora Pacífico Electronics Cía. Ltda.",
    contacto: "María Fernanda Viteri",
    email: "mviteri@pacificoelectronics.ec",
    telefono: "0987654321",
    activo: true,
  },
  {
    id: "prov-003",
    ruc: "1791845620001",
    razonSocial: "Comercializadora Pichincha Digital S.A.",
    contacto: "Diego Salazar",
    email: "dsalazar@pichinchadigital.ec",
    telefono: "0992345678",
    activo: true,
  },
  {
    id: "prov-004",
    ruc: "0992763419001",
    razonSocial: "TecnoGuayas Mayorista S.A.",
    contacto: "Andrea Zambrano",
    email: "compras@tecnoguayas.ec",
    telefono: "0984512390",
    activo: true,
  },
  {
    id: "prov-005",
    ruc: "0190482751001",
    razonSocial: "Grupo Empresarial Cuenca Móvil Cía. Ltda.",
    contacto: "José Luis Ordóñez",
    email: "contacto@cuencamovil.ec",
    telefono: "0996789012",
    activo: true,
  },
];

let siguienteConsecutivo = 6;

export async function obtenerProveedores(): Promise<Proveedor[]> {
  return proveedoresMock.map((proveedor) => ({ ...proveedor }));
}

export async function obtenerProveedorPorId(
  id: string
): Promise<Proveedor | null> {
  const encontrado = proveedoresMock.find((proveedor) => proveedor.id === id);
  return encontrado ? { ...encontrado } : null;
}

export async function crearProveedor(
  datos: ProveedorInput
): Promise<Proveedor> {
  const rucExistente = proveedoresMock.some(
    (proveedor) => proveedor.ruc === datos.ruc
  );
  if (rucExistente) {
    throw new Error("Ya existe un proveedor con ese RUC");
  }

  const nuevoProveedor: Proveedor = {
    id: `prov-${String(siguienteConsecutivo).padStart(3, "0")}`,
    ruc: datos.ruc,
    razonSocial: datos.razonSocial,
    contacto: datos.contacto ?? null,
    email: datos.email ?? null,
    telefono: datos.telefono ?? null,
    activo: true,
  };
  siguienteConsecutivo += 1;
  proveedoresMock.push(nuevoProveedor);
  return { ...nuevoProveedor };
}

export async function actualizarProveedor(
  id: string,
  datos: ProveedorInput
): Promise<Proveedor> {
  const indice = proveedoresMock.findIndex((proveedor) => proveedor.id === id);
  if (indice === -1) {
    throw new Error("Proveedor no encontrado");
  }

  const rucExistente = proveedoresMock.some(
    (proveedor) => proveedor.ruc === datos.ruc && proveedor.id !== id
  );
  if (rucExistente) {
    throw new Error("Ya existe otro proveedor con ese RUC");
  }

  const actual = proveedoresMock[indice];
  const actualizado: Proveedor = {
    ...actual,
    ruc: datos.ruc,
    razonSocial: datos.razonSocial,
    contacto: datos.contacto ?? null,
    email: datos.email ?? null,
    telefono: datos.telefono ?? null,
  };
  proveedoresMock[indice] = actualizado;
  return { ...actualizado };
}