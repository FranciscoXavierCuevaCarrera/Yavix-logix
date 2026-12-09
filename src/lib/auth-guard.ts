import { Rol } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const INACTIVITY_LIMIT_MS = 8 * 60 * 60 * 1000; // 8 horas
const ACTIVITY_THROTTLE_MS = 5 * 60 * 1000; // 5 minutos

export type AuthGuardErrorCode =
  | "UNAUTHORIZED"
  | "INACTIVE_USER"
  | "SESSION_EXPIRED"
  | "FORBIDDEN"
  | "OPERATOR_WITHOUT_WAREHOUSE";

export class AuthGuardError extends Error {
  public readonly status: 401 | 403;
  public readonly code: AuthGuardErrorCode;

  constructor(
    message: string,
    status: 401 | 403,
    code: AuthGuardErrorCode
  ) {
    super(message);
    this.name = "AuthGuardError";
    this.status = status;
    this.code = code;
  }
}

export interface AuthenticatedUser {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  bodegaId: string | null;
  bodegaCodigo: string | null;
  bodegaNombre: string | null;
}

async function verifySessionInDatabase(
  allowedRoles?: readonly Rol[]
): Promise<AuthenticatedUser> {
  const session = await auth();
  const sessionUserId = session?.user?.id;

  if (!sessionUserId) {
    throw new AuthGuardError(
      "Sesión no encontrada. Inicia sesión para continuar.",
      401,
      "UNAUTHORIZED"
    );
  }

  const usuario = await prisma.usuario.findUnique({
    where: { id: sessionUserId },
    select: {
      id: true,
      nombre: true,
      email: true,
      rol: true,
      activo: true,
      bodegaId: true,
      lastActivityAt: true,
      bodega: {
        select: {
          codigo: true,
          nombre: true,
        },
      },
    },
  });

  if (!usuario || !usuario.activo) {
    throw new AuthGuardError(
      "Tu usuario se encuentra inactivo o no existe.",
      401,
      "INACTIVE_USER"
    );
  }

  const now = new Date();
  const elapsedMs = now.getTime() - usuario.lastActivityAt.getTime();
  if (elapsedMs > INACTIVITY_LIMIT_MS) {
    throw new AuthGuardError(
      "Tu sesión expiró tras superar las 8 horas de inactividad.",
      401,
      "SESSION_EXPIRED"
    );
  }

  if (usuario.rol === Rol.OPERADOR && !usuario.bodegaId) {
    throw new AuthGuardError(
      "Un usuario con rol OPERADOR debe tener una bodegaId asignada.",
      403,
      "OPERATOR_WITHOUT_WAREHOUSE"
    );
  }

  if (
    allowedRoles &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(usuario.rol)
  ) {
    throw new AuthGuardError(
      "No tienes permisos para acceder a este recurso.",
      403,
      "FORBIDDEN"
    );
  }

  if (elapsedMs > ACTIVITY_THROTTLE_MS) {
    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { lastActivityAt: now },
    });
  }

  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
    bodegaId: usuario.bodegaId,
    bodegaCodigo: usuario.bodega?.codigo ?? null,
    bodegaNombre: usuario.bodega?.nombre ?? null,
  };
}

/**
 * Valida la sesión activa contra PostgreSQL para Server Actions y Route Handlers.
 */
export async function requireAuth(
  allowedRoles?: readonly Rol[]
): Promise<AuthenticatedUser> {
  return verifySessionInDatabase(allowedRoles);
}

/**
 * Variante para Server Components: redirige a `/login` o `/` si falla la validación.
 */
export async function requirePageAuth(
  allowedRoles?: readonly Rol[]
): Promise<AuthenticatedUser> {
  try {
    return await verifySessionInDatabase(allowedRoles);
  } catch (error: unknown) {
    if (error instanceof AuthGuardError) {
      if (error.code === "SESSION_EXPIRED") {
        redirect("/login?reason=expired");
      }
      if (error.code === "INACTIVE_USER") {
        redirect("/login?reason=inactive");
      }
      if (error.code === "OPERATOR_WITHOUT_WAREHOUSE") {
        redirect("/login?reason=no_warehouse");
      }
      if (error.code === "FORBIDDEN") {
        redirect("/?error=forbidden");
      }
      redirect("/login");
    }
    throw error;
  }
}
