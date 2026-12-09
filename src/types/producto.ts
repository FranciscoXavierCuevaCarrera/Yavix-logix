export type Producto = {
  id: string;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  requiereSerie: boolean;
  mesesGarantia: number;
  stockMinimo: number;
  costoPromedio: number;
  precioVenta: number;
  activo: boolean;
};

export type ProductoSinCostos = Omit<Producto, "costoPromedio">;

export type ProductoInput = {
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  requiereSerie: boolean;
  mesesGarantia: number;
  stockMinimo: number;
  costoPromedio: number;
  precioVenta: number;
};