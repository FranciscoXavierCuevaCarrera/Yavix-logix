import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { puedeHacer, puedeVerCostos } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import {
  type CatalogoProductoRow,
  ProductosClient,
} from "./productos-client";

async function ProductosContent() {
  const user = await requirePageAuth();
  const canViewCosts = puedeVerCostos(user.rol);
  const canEdit = puedeHacer(user.rol, "productos_editar");

  const rawProductos = await prisma.producto.findMany({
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
      precioVenta: true,
      costoPromedio: canViewCosts,
      activo: true,
    },
  });

  const productos: CatalogoProductoRow[] = rawProductos.map((p) => ({
    id: p.id,
    sku: p.sku,
    nombre: p.nombre,
    marca: p.marca,
    categoria: p.categoria,
    requiereSerie: p.requiereSerie,
    mesesGarantiaCliente: p.mesesGarantiaCliente,
    mesesGarantiaProveedor: p.mesesGarantiaProveedor,
    stockMinimo: p.stockMinimo,
    precioVenta: p.precioVenta.toFixed(2),
    ...(canViewCosts && p.costoPromedio
      ? { costoPromedio: p.costoPromedio.toFixed(2) }
      : {}),
    activo: p.activo,
  }));

  return (
    <ProductosClient
      productos={productos}
      canViewCosts={canViewCosts}
      canEdit={canEdit}
    />
  );
}

export default function CatalogoProductosPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando catálogo de productos...
        </div>
      }
    >
      <ProductosContent />
    </Suspense>
  );
}
