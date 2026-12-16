
import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Package, type LucideIcon } from "lucide-react";

import { puedeHacer, puedeVerModulo } from "@/lib/permissions";
import { obtenerRolActual } from "@/lib/session";

type AccionTarjeta = {
  etiqueta: string;
  href: string;
};

type Tarjeta = {
  id: string;
  titulo: string;
  descripcion: string;
  href: string;
  icono: LucideIcon;
  acciones: AccionTarjeta[];
};

export default async function CatalogoPage() {
  const rol = await obtenerRolActual();

  if (rol === null) {
    redirect("/login");
  }

  // Cada tarjeta y acción se muestran según los permisos del rol.
  // Las rutas también deben validar los permisos correspondientes.
  const tarjetas: Tarjeta[] = [];

  if (puedeVerModulo(rol, "catalogo")) {
    tarjetas.push({
      id: "productos",
      titulo: "Productos",
      descripcion: "Consulta y busca los productos por SKU o nombre.",
      href: "/catalogo/productos",
      icono: Package,
      acciones: puedeHacer(rol, "productos_editar")
        ? [
            {
              etiqueta: "Nuevo producto",
              href: "/catalogo/productos/nuevo",
            },
          ]
        : [],
    });

    tarjetas.push({
      id: "proveedores",
      titulo: "Proveedores",
      descripcion: "Consulta los proveedores registrados.",
      href: "/catalogo/proveedores",
      icono: Building2,
      acciones: puedeHacer(rol, "proveedores_gestionar")
        ? [
            {
              etiqueta: "Nuevo proveedor",
              href: "/catalogo/proveedores/nuevo",
            },
          ]
        : [],
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Catálogo
        </h1>

        <p className="mt-1 text-sm text-slate-600">
          Elige qué quieres consultar o gestionar.
        </p>
      </div>

      {tarjetas.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Tu rol no tiene secciones disponibles en el catálogo.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tarjetas.map((tarjeta) => {
            const Icono = tarjeta.icono;

            return (
              <article
                key={tarjeta.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icono className="size-5" aria-hidden="true" />
                  </span>

                  <h2 className="text-lg font-semibold text-slate-900">
                    {tarjeta.titulo}
                  </h2>
                </div>

                <p className="mt-3 flex-1 text-sm text-slate-600">
                  {tarjeta.descripcion}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={tarjeta.href}
                    className="inline-flex min-h-11 items-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700"
                  >
                    Abrir {tarjeta.titulo.toLowerCase()}
                  </Link>

                  {tarjeta.acciones.map((accion) => (
                    <Link
                      key={accion.href}
                      href={accion.href}
                      className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {accion.etiqueta}
                    </Link>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
