
import { NextResponse, type NextRequest } from "next/server";
import {
  MODULOS,
  esRol,
  puedeHacer,
  puedeVerModulo,
  type Accion,
  type Modulo,
} from "@/lib/permissions";

const COOKIE_ROL = "rol_sesion";

function esModulo(valor: string): valor is Modulo {
  return (MODULOS as readonly string[]).includes(valor);
}

// Solo las rutas de creación y edición requieren permisos de gestión.
const RUTAS_CON_ACCION: { patron: RegExp; accion: Accion }[] = [
  {
    patron: /^\/catalogo\/proveedores\/nuevo\/?$/,
    accion: "proveedores_gestionar",
  },
  {
    patron: /^\/catalogo\/proveedores\/[^/]+\/editar\/?$/,
    accion: "proveedores_gestionar",
  },
  {
    patron: /^\/catalogo\/productos\/nuevo\/?$/,
    accion: "productos_editar",
  },
  {
    patron: /^\/catalogo\/productos\/[^/]+\/editar\/?$/,
    accion: "productos_editar",
  },
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Login es público.
  if (pathname === "/login") {
    return NextResponse.next();
  }

  const valor = request.cookies.get(COOKIE_ROL)?.value;
  const rol = valor !== undefined && esRol(valor) ? valor : null;

  // Sin sesión válida, redirigir al login.
  if (rol === null) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Comprobar si el rol puede ver el módulo.
  const primerSegmento = pathname.split("/")[1] ?? "";

  if (esModulo(primerSegmento) && !puedeVerModulo(rol, primerSegmento)) {
    return NextResponse.redirect(new URL("/catalogo", request.url));
  }

  // Comprobar permisos específicos de creación y edición.
  const regla = RUTAS_CON_ACCION.find((item) =>
    item.patron.test(pathname)
  );

  if (regla && !puedeHacer(rol, regla.accion)) {
    return NextResponse.redirect(new URL("/catalogo", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
