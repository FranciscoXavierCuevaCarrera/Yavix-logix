import { Rol } from "@prisma/client";
import { Eye, Plus, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { ComprasTabs } from "@/components/compras/compras-tabs";
import type { ComprasOrdenRow } from "@/components/compras/orders-panel";
import type { ComprasProductoRow } from "@/components/compras/products-panel";
import type { ComprasProveedorRow } from "@/components/compras/suppliers-panel";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

async function ComprasContent() {
  const user = await requirePageAuth([Rol.COMPRAS, Rol.ADMIN, Rol.GERENTE]);
  const canEdit = user.rol === Rol.COMPRAS || user.rol === Rol.ADMIN;

  const [rawOrdenes, rawProductos, rawProveedores] = await Promise.all([
    prisma.ordenCompra.findMany({
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        codigo: true,
        estado: true,
        createdAt: true,
        proveedor: {
          select: { ruc: true, razonSocial: true },
        },
        bodegaDestino: {
          select: { codigo: true, nombre: true },
        },
        creadoPor: {
          select: { nombre: true },
        },
        detalles: {
          select: {
            cantidadOrdenada: true,
            cantidadRecibida: true,
            costoUnitario: true,
          },
        },
      },
    }),
    prisma.producto.findMany({
      orderBy: [{ activo: "desc" }, { sku: "asc" }],
      select: {
        id: true,
        sku: true,
        nombre: true,
        marca: true,
        categoria: true,
        requiereSerie: true,
        mesesGarantiaCliente: true,
        mesesGarantiaProveedor: true,
        stockMinimo: true,
        costoPromedio: true,
        precioVenta: true,
        activo: true,
      },
    }),
    prisma.proveedor.findMany({
      orderBy: [{ activo: "desc" }, { razonSocial: "asc" }],
      select: {
        id: true,
        ruc: true,
        razonSocial: true,
        contacto: true,
        email: true,
        telefono: true,
        activo: true,
      },
    }),
  ]);

  const ordenes: ComprasOrdenRow[] = rawOrdenes.map((oc) => {
    const totalOrdenadas = oc.detalles.reduce(
      (sum, d) => sum + d.cantidadOrdenada,
      0
    );
    const totalRecibidas = oc.detalles.reduce(
      (sum, d) => sum + d.cantidadRecibida,
      0
    );
    const montoTotal = oc.detalles
      .reduce((sum, d) => sum + d.cantidadOrdenada * Number(d.costoUnitario), 0)
      .toFixed(2);

    return {
      id: oc.id,
      codigo: oc.codigo,
      estado: oc.estado,
      proveedorRazonSocial: oc.proveedor.razonSocial,
      proveedorRuc: oc.proveedor.ruc,
      bodegaCodigo: oc.bodegaDestino.codigo,
      bodegaNombre: oc.bodegaDestino.nombre,
      creadoPorNombre: oc.creadoPor.nombre,
      totalLineas: oc.detalles.length,
      totalOrdenadas,
      totalRecibidas,
      montoTotal,
      createdAt: oc.createdAt.toISOString(),
    };
  });

  const productos: ComprasProductoRow[] = rawProductos.map((p) => ({
    ...p,
    costoPromedio: p.costoPromedio.toFixed(2),
    precioVenta: p.precioVenta.toFixed(2),
  }));

  const proveedores: ComprasProveedorRow[] = rawProveedores;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <ShoppingCart className="size-4 text-slate-700" />
            Abastecimiento y Órdenes de Compra
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Compras y Catálogo Maestro
          </h1>
          <p className="text-sm text-slate-600">
            Gestión de órdenes de compra (OC), catálogo de SKUs y proveedores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!canEdit ? (
            <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-800">
              <Eye className="size-4" />
              Modo solo lectura (GERENTE)
            </div>
          ) : (
            <Link
              href="/compras/nueva"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Nueva orden de compra
            </Link>
          )}
        </div>
      </div>

      <ComprasTabs
        ordenes={ordenes}
        productos={productos}
        proveedores={proveedores}
        canEdit={canEdit}
      />
    </div>
  );
}

export default function ComprasPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando módulo de compras...
        </div>
      }
    >
      <ComprasContent />
    </Suspense>
  );
}
