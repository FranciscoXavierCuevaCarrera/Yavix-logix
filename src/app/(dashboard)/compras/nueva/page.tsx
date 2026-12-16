import { Rol } from "@prisma/client";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import CompraForm from "../compra-form";

async function NuevaCompraContent() {
  await requirePageAuth([Rol.COMPRAS, Rol.ADMIN]);

  const [proveedores, bodegas, rawProductos] = await Promise.all([
    prisma.proveedor.findMany({
      where: { activo: true },
      orderBy: { razonSocial: "asc" },
      select: { id: true, ruc: true, razonSocial: true },
    }),
    prisma.bodega.findMany({
      where: { activa: true },
      orderBy: { codigo: "asc" },
      select: { id: true, codigo: true, nombre: true },
    }),
    prisma.producto.findMany({
      where: { activo: true },
      orderBy: { sku: "asc" },
      select: {
        id: true,
        sku: true,
        nombre: true,
        requiereSerie: true,
        costoPromedio: true,
      },
    }),
  ]);

  const productos = rawProductos.map((p) => ({
    ...p,
    costoPromedio: p.costoPromedio.toFixed(2),
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Nueva orden de compra
          </h1>
          <p className="text-sm text-slate-600">
            Registra una orden de compra en borrador para posterior aprobación y recepción física.
          </p>
        </div>
        <Link
          href="/compras"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          Volver a compras
        </Link>
      </div>

      <CompraForm
        proveedores={proveedores}
        bodegas={bodegas}
        productos={productos}
      />
    </div>
  );
}

export default function NuevaCompraPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando formulario de orden de compra...
        </div>
      }
    >
      <NuevaCompraContent />
    </Suspense>
  );
}
