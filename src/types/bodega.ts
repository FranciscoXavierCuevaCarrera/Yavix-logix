export type Bodega = {
  id: string;
  codigo: string;
  nombre: string;
  direccion: string;
  activa: boolean;
};

// MOCK: datos de ejemplo con la forma de DATABASE.md.
export const bodegasMock: Bodega[] = [
  {
    id: "bod-001",
    codigo: "BOD-UIO-01",
    nombre: "Bodega Quito Norte",
    direccion: "Av. De los Shyris y Naciones Unidas, Quito",
    activa: true,
  },
  {
    id: "bod-002",
    codigo: "BOD-GYE-01",
    nombre: "Bodega Guayaquil Centro",
    direccion: "Av. 9 de Octubre y Malecón, Guayaquil",
    activa: true,
  },
];