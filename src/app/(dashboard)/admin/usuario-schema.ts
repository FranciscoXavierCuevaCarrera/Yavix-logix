import { z } from "zod";
import { ROLES } from "@/lib/permissions";

export const esquemaUsuario = z.object({
  nombre: z.string().trim().min(1, "Ingresa el nombre"),
  correo: z
    .string()
    .trim()
    .min(1, "Ingresa el correo electrónico")
    .email("Ingresa un correo válido"),
  rol: z.enum(ROLES, { message: "Elige un rol" }),
  activo: z.boolean(),
});

export type DatosUsuario = z.infer<typeof esquemaUsuario>;