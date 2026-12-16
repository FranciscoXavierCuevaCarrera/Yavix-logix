import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";
import {
  MODULOS,
  esRol,
  puedeHacer,
  puedeVerModulo,
  type Accion,
  type Modulo,
} from "@/lib/permissions";

const { auth } = NextAuth(authConfig);

function esModulo(valor: string): valor is Modulo {
  return (MODULOS as readonly string[]).includes(valor);
}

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
  {
    patron: /^\/compras\/nueva\/?$/,
    accion: "compras_gestionar",
  },
];

export default auth((request) => {
  const { pathname } = request.nextUrl;

  if (pathname === "/login" || pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  const rawRol = request.auth?.user?.rol;
  const rol = typeof rawRol === "string" && esRol(rawRol) ? rawRol : null;

  if (rol === null) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Ruta específica de auditoría (/admin/auditoria): permitida a GERENTE y ADMIN
  if (pathname === "/admin/auditoria" || pathname.startsWith("/admin/auditoria/")) {
    if (!puedeVerModulo(rol, "auditoria")) {
      return NextResponse.redirect(new URL("/?error=forbidden", request.url));
    }
    return NextResponse.next();
  }

  const primerSegmento = pathname.split("/")[1] ?? "";

  if (esModulo(primerSegmento) && !puedeVerModulo(rol, primerSegmento)) {
    return NextResponse.redirect(new URL("/?error=forbidden", request.url));
  }

  const regla = RUTAS_CON_ACCION.find((item) => item.patron.test(pathname));
  if (regla && !puedeHacer(rol, regla.accion)) {
    return NextResponse.redirect(new URL("/?error=forbidden", request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/auth|.*\\..*).*)"],
};
