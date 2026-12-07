export type Proveedor = {
  id: string;
  ruc: string;
  razonSocial: string;
  contacto: string | null;
  email: string | null;
  telefono: string | null;
  activo: boolean;
};

export type ProveedorInput = {
  ruc: string;
  razonSocial: string;
  contacto?: string | null;
  email?: string | null;
  telefono?: string | null;
};
