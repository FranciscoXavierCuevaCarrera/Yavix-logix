import { z } from "zod";

import type { Producto, ProductoInput } from "@/types/producto";

export type { Producto, ProductoInput };

export const productoFormSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(1, "El SKU es obligatorio.")
    .max(50, "El SKU no puede superar los 50 caracteres.")
    .regex(/^\S+$/, "El SKU no puede contener espacios."),
  nombre: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio.")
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
    .min(1, "La categoría es obligatoria.")
    .max(80, "La categoría no puede superar los 80 caracteres."),
  requiereSerie: z.boolean(),
  mesesGarantia: z
    .number("Ingresa los meses de garantía.")
    .int("Los meses de garantía deben ser un número entero.")
    .min(0, "Los meses de garantía no pueden ser negativos."),
  stockMinimo: z
    .number("Ingresa el stock mínimo.")
    .int("El stock mínimo debe ser un número entero.")
    .min(0, "El stock mínimo no puede ser negativo."),
  precioVenta: z
    .number("Ingresa el precio de venta.")
    .finite("Ingresa un precio de venta válido.")
    .min(0, "El precio de venta no puede ser negativo."),
  activo: z.boolean(),
});

export type ProductoFormValues = z.infer<typeof productoFormSchema>;

export function toProductoFormValues(
  producto?: Partial<Producto> | null
): ProductoFormValues {
  return {
    sku: producto?.sku ?? "",
    nombre: producto?.nombre ?? "",
    marca: producto?.marca ?? "",
    categoria: producto?.categoria ?? "",
    requiereSerie: producto?.requiereSerie ?? true,
    mesesGarantia: producto?.mesesGarantia ?? 12,
    stockMinimo: producto?.stockMinimo ?? 5,
    precioVenta: producto?.precioVenta ?? 0,
    activo: producto?.activo ?? true,
  };
}

export function toProductoPayload(
  values: ProductoFormValues
): ProductoInput {
  return {
    sku: values.sku.trim(),
    nombre: values.nombre.trim(),
    marca: values.marca.trim(),
    categoria: values.categoria.trim(),
    requiereSerie: values.requiereSerie,
    mesesGarantia: values.mesesGarantia,
    stockMinimo: values.stockMinimo,
    precioVenta: values.precioVenta,
    activo: values.activo,
  };
}
