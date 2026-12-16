import { z } from "zod";

export const esquemaLogin = z.object({
  correo: z
    .string()
    .min(1, "Ingresa tu correo electrónico")
    .email("Ingresa un correo válido"),
  contrasena: z
    .string()
    .min(1, "Ingresa tu contraseña")
    .min(8, "La contraseña debe tener al menos 8 caracteres"),
});

export type DatosLogin = z.infer<typeof esquemaLogin>;