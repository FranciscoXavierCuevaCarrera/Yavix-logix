import { Prisma } from "@prisma/client";
import { AuthGuardError } from "@/lib/auth-guard";

export type ActionResult<T = void> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string };

export function toActionError(
  error: unknown,
  fallbackMessage = "Ocurrió un error al procesar la solicitud."
): { ok: false; error: string } {
  if (error instanceof AuthGuardError) {
    return { ok: false, error: error.message };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return {
        ok: false,
        error: "Ya existe un registro con ese identificador único.",
      };
    }
    if (error.code === "P2025") {
      return {
        ok: false,
        error: "El registro solicitado no existe.",
      };
    }
  }

  if (error instanceof Error && error.message) {
    return { ok: false, error: error.message };
  }

  return { ok: false, error: fallbackMessage };
}
