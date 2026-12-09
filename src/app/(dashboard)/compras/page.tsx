import { Rol } from "@prisma/client";
import { Eye, ShoppingCart } from "lucide-react";
import { Suspense } from "react";
import { ComprasTabs } from "@/components/compras/compras-tabs";
import type { ComprasProductoRow } from "@/components/compras/products-panel";
import type { ComprasProveedorRow } from "@/components/compras/suppliers-panel";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

async function ComprasContent() {
  const user = await requirePageAuth([Rol.COMPRAS, Rol.ADMIN, Rol.GERENTE]);
  const canEdit = user.rol === Rol.COMPRAS || user.rol === Rol.ADMIN;

  const [rawProductos, rawProveedores] = await Promise.all([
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
            Abastecimiento y Catálogo Maestro
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Productos y Proveedores
          </h1>
          <p className="text-sm text-slate-600">
            Administración del catálogo de SKUs serializados/accesorios y registro de proveedores.
          </p>
        </div>

        {!canEdit ? (
          <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-800">
            <Eye className="size-4" />
            Modo solo lectura (GERENTE)
          </div>
        ) : null}
      </div>

      <ComprasTabs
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
          Cargando catálogo y proveedores...
        </div>
      }
    >
      <ComprasContent />
    </Suspense>
  );
}
