import { Rol } from "@prisma/client";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { EditarProductoClient } from "./editar-producto-client";

interface EditarProductoPageProps {
  params: Promise<{ id: string }>;
}

async function EditarProductoContent({ params }: EditarProductoPageProps) {
  const [, { id }] = await Promise.all([
    requirePageAuth([Rol.ADMIN, Rol.COMPRAS]),
    params,
  ]);

  const producto = await prisma.producto.findUnique({
    where: { id },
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
  });

  if (!producto) {
    notFound();
  }

  return (
    <EditarProductoClient
      id={producto.id}
      initialData={{
        id: producto.id,
        sku: producto.sku,
        nombre: producto.nombre,
        marca: producto.marca,
        categoria: producto.categoria,
        requiereSerie: producto.requiereSerie,
        mesesGarantiaCliente: producto.mesesGarantiaCliente,
        mesesGarantiaProveedor: producto.mesesGarantiaProveedor,
        stockMinimo: producto.stockMinimo,
        costoPromedio: Number(producto.costoPromedio),
        precioVenta: Number(producto.precioVenta),
        activo: producto.activo,
      }}
    />
  );
}

export default function EditarProductoPage({
  params,
}: EditarProductoPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando producto...
        </div>
      }
    >
      <EditarProductoContent params={params} />
    </Suspense>
  );
}
