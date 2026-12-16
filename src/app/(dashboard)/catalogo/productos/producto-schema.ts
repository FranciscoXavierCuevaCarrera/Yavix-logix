import { z } from "zod";

export interface ProductoCatalogoFormData {
  id?: string;
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  requiereSerie: boolean;
  mesesGarantiaCliente: number;
  mesesGarantiaProveedor: number;
  stockMinimo: number;
  costoPromedio: number;
  precioVenta: number;
  activo: boolean;
}

export interface ProductoActionPayload {
  sku: string;
  nombre: string;
  marca: string;
  categoria: string;
  requiereSerie: boolean;
  mesesGarantiaCliente: number;
  mesesGarantiaProveedor: number;
  stockMinimo: number;
  costoPromedio: string;
  precioVenta: string;
  activo: boolean;
}

export const productoFormSchema = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "El SKU es obligatorio (mínimo 2 caracteres).")
    .max(50, "El SKU no puede superar los 50 caracteres.")
    .regex(
      /^[A-Z0-9-]+$/,
      "El SKU solo puede contener letras mayúsculas, números y guiones."
    ),
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(150, "El nombre no puede superar los 150 caracteres."),
  marca: z
    .string()
    .trim()
    .min(1, "La marca es obligatoria.")
    .max(80, "La marca no puede superar los 80 caracteres."),
  categoria: z
    .string()
    .trim()
    .min(2, "La categoría debe tener al menos 2 caracteres.")
    .max(80, "La categoría no puede superar los 80 caracteres."),
  requiereSerie: z.boolean(),
  mesesGarantiaCliente: z
    .number("Ingresa los meses de garantía al cliente.")
    .int("Los meses de garantía deben ser un número entero.")
    .min(0, "La garantía al cliente no puede ser negativa."),
  mesesGarantiaProveedor: z
    .number("Ingresa los meses de garantía del proveedor.")
    .int("Los meses de garantía deben ser un número entero.")
    .min(0, "La garantía del proveedor no puede ser negativa."),
  stockMinimo: z
    .number("Ingresa el stock mínimo.")
    .int("El stock mínimo debe ser un número entero.")
    .min(0, "El stock mínimo no puede ser negativo."),
  costoPromedio: z
    .number("Ingresa el costo promedio.")
    .finite("Ingresa un costo promedio válido.")
    .min(0, "El costo promedio no puede ser negativo."),
  precioVenta: z
    .number("Ingresa el precio de venta.")
    .finite("Ingresa un precio de venta válido.")
    .min(0, "El precio de venta no puede ser negativo."),
  activo: z.boolean(),
});

export type ProductoFormValues = z.infer<typeof productoFormSchema>;

export function toProductoFormValues(
  producto?: Partial<ProductoCatalogoFormData> | null
): ProductoFormValues {
  return {
    sku: producto?.sku ?? "",
    nombre: producto?.nombre ?? "",
    marca: producto?.marca ?? "",
    categoria: producto?.categoria ?? "",
    requiereSerie: producto?.requiereSerie ?? true,
    mesesGarantiaCliente: producto?.mesesGarantiaCliente ?? 12,
    mesesGarantiaProveedor: producto?.mesesGarantiaProveedor ?? 12,
    stockMinimo: producto?.stockMinimo ?? 5,
    costoPromedio: producto?.costoPromedio ?? 0,
    precioVenta: producto?.precioVenta ?? 0,
    activo: producto?.activo ?? true,
  };
}

export function toProductoPayload(
  values: ProductoFormValues
): ProductoActionPayload {
  return {
    sku: values.sku.trim().toUpperCase(),
    nombre: values.nombre.trim(),
    marca: values.marca.trim(),
    categoria: values.categoria.trim(),
    requiereSerie: values.requiereSerie,
    mesesGarantiaCliente: values.mesesGarantiaCliente,
    mesesGarantiaProveedor: values.mesesGarantiaProveedor,
    stockMinimo: values.stockMinimo,
    costoPromedio: values.costoPromedio.toFixed(2),
    precioVenta: values.precioVenta.toFixed(2),
    activo: values.activo,
  };
}
