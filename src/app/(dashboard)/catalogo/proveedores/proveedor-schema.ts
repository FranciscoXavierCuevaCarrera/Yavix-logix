
import { z } from "zod";

import type { Proveedor, ProveedorInput } from "@/types/proveedor";

export type { Proveedor, ProveedorInput };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TELEFONO_REGEX = /^[+\d\s()-]{7,20}$/;

export const proveedorFormSchema = z.object({
  ruc: z
    .string()
    .trim()
    .min(1, "El RUC es obligatorio.")
    .regex(/^\d{13}$/, "El RUC debe tener exactamente 13 dígitos numéricos."),
  razonSocial: z
    .string()
    .trim()
    .min(1, "La razón social es obligatoria.")
    .min(3, "La razón social debe tener al menos 3 caracteres.")
    .max(150, "La razón social no puede superar los 150 caracteres."),
  contacto: z
    .string()
    .trim()
    .max(100, "El nombre de contacto no puede superar los 100 caracteres.")
    .refine(
      (valor) => valor.length === 0 || valor.length >= 2,
      "El nombre de contacto debe tener al menos 2 caracteres."
    ),
  email: z
    .string()
    .trim()
    .max(120, "El correo electrónico no puede superar los 120 caracteres.")
    .refine(
      (valor) => valor.length === 0 || EMAIL_REGEX.test(valor),
      "Ingresa un correo electrónico válido."
    ),
  telefono: z
    .string()
    .trim()
    .max(20, "El teléfono no puede superar los 20 caracteres.")
    .refine(
      (valor) => valor.length === 0 || TELEFONO_REGEX.test(valor),
      "Ingresa un número de teléfono válido."
    )
    .refine(
      (valor) => valor.length === 0 || valor.replace(/\D/g, "").length >= 7,
      "El teléfono debe contener al menos 7 dígitos."
    ),
});

export type ProveedorFormValues = z.infer<typeof proveedorFormSchema>;

export function toProveedorFormValues(
  proveedor?: Partial<Proveedor> | null
): ProveedorFormValues {
  return {
    ruc: proveedor?.ruc ?? "",
    razonSocial: proveedor?.razonSocial ?? "",
    contacto: proveedor?.contacto ?? "",
    email: proveedor?.email ?? "",
    telefono: proveedor?.telefono ?? "",
  };
}

export function toProveedorPayload(
  values: ProveedorFormValues
): ProveedorInput {
  const contacto = values.contacto.trim();
  const email = values.email.trim();
  const telefono = values.telefono.trim();

  return {
    ruc: values.ruc.trim(),
    razonSocial: values.razonSocial.trim(),
    contacto: contacto || null,
    email: email || null,
    telefono: telefono || null,
  };
}
