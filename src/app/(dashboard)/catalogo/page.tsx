import { Building2, Eye, Package, ShoppingCart, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { puedeHacer, puedeVerCostos, puedeVerModulo } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

interface AccionTarjeta {
  etiqueta: string;
  href: string;
}

interface Tarjeta {
  id: string;
  titulo: string;
  descripcion: string;
  cantidad: number;
  href: string;
  icono: LucideIcon;
  acciones: AccionTarjeta[];
}

async function CatalogoContent() {
  const user = await requirePageAuth();

  const [productosActivos, proveedoresActivos] = await Promise.all([
    prisma.producto.count({ where: { activo: true } }),
    prisma.proveedor.count({ where: { activo: true } }),
  ]);

  const canEditProductos = puedeHacer(user.rol, "productos_editar");
  const canEditProveedores = puedeHacer(user.rol, "proveedores_gestionar");
  const canViewCosts = puedeVerCostos(user.rol);
  const canViewCompras = puedeVerModulo(user.rol, "compras");

  const tarjetas: Tarjeta[] = [
    {
      id: "productos",
      titulo: "Productos",
      descripcion: canViewCosts
        ? "Consulta y administra los SKUs serializados y accesorios registrados en PostgreSQL."
        : "Consulta el catálogo de SKUs serializados y accesorios (sin costos de adquisición).",
      cantidad: productosActivos,
      href: "/catalogo/productos",
      icono: Package,
      acciones: canEditProductos
        ? [{ etiqueta: "Nuevo producto", href: "/catalogo/productos/nuevo" }]
        : [],
    },
    {
      id: "proveedores",
      titulo: "Proveedores",
      descripcion:
        "Consulta el directorio maestro de proveedores autorizados para abastecimiento y RMA.",
      cantidad: proveedoresActivos,
      href: "/catalogo/proveedores",
      icono: Building2,
      acciones: canEditProveedores
        ? [{ etiqueta: "Nuevo proveedor", href: "/catalogo/proveedores/nuevo" }]
        : [],
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Catálogo Maestro
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Productos y proveedores sincronizados con PostgreSQL y auditoría en LogAuditoriaSistema.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!canEditProductos ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
              <Eye className="size-3.5" />
              Modo lectura ({user.rol})
            </span>
          ) : null}

          {canViewCompras ? (
            <Link
              href="/compras"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ShoppingCart className="size-4" />
              Ir a Órdenes de Compra
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {tarjetas.map((tarjeta) => {
          const Icono = tarjeta.icono;
          return (
            <article
              key={tarjeta.id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Icono className="size-5" aria-hidden="true" />
                  </span>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {tarjeta.titulo}
                  </h2>
                </div>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                  {tarjeta.cantidad} activos
                </span>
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
    </div>
  );
}

export default function CatalogoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando catálogo maestro...
        </div>
      }
    >
      <CatalogoContent />
    </Suspense>
  );
}
