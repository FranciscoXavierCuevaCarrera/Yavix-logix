import { Rol } from "@prisma/client";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import CompraDetalle, { type CompraDetalleData } from "../compra-detalle";

interface DetalleCompraPageProps {
  params: Promise<{ id: string }>;
}

async function DetalleCompraContent({ params }: DetalleCompraPageProps) {
  const [user, { id }] = await Promise.all([
    requirePageAuth([Rol.COMPRAS, Rol.ADMIN, Rol.GERENTE]),
    params,
  ]);

  const orden = await prisma.ordenCompra.findUnique({
    where: { id },
    select: {
      id: true,
      codigo: true,
      estado: true,
      observaciones: true,
      createdAt: true,
      updatedAt: true,
      proveedor: {
        select: { ruc: true, razonSocial: true },
      },
      bodegaDestino: {
        select: { codigo: true, nombre: true },
      },
      creadoPor: {
        select: { nombre: true, email: true },
      },
      detalles: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          productoId: true,
          cantidadOrdenada: true,
          cantidadRecibida: true,
          costoUnitario: true,
          producto: {
            select: {
              sku: true,
              nombre: true,
              marca: true,
              requiereSerie: true,
            },
          },
        },
      },
    },
  });

  if (!orden) {
    notFound();
  }

  const canEdit = user.rol === Rol.COMPRAS || user.rol === Rol.ADMIN;

  const detalles = orden.detalles.map((d) => {
    const subtotal = (d.cantidadOrdenada * Number(d.costoUnitario)).toFixed(2);
    return {
      id: d.id,
      productoId: d.productoId,
      sku: d.producto.sku,
      nombre: d.producto.nombre,
      marca: d.producto.marca,
      requiereSerie: d.producto.requiereSerie,
      cantidadOrdenada: d.cantidadOrdenada,
      cantidadRecibida: d.cantidadRecibida,
      costoUnitario: d.costoUnitario.toFixed(2),
      subtotal,
    };
  });

  const montoTotal = orden.detalles
    .reduce((sum, d) => sum + d.cantidadOrdenada * Number(d.costoUnitario), 0)
    .toFixed(2);

  const data: CompraDetalleData = {
    id: orden.id,
    codigo: orden.codigo,
    estado: orden.estado,
    observaciones: orden.observaciones,
    createdAt: orden.createdAt.toISOString(),
    updatedAt: orden.updatedAt.toISOString(),
    proveedor: orden.proveedor,
    bodegaDestino: orden.bodegaDestino,
    creadoPor: orden.creadoPor,
    detalles,
    montoTotal,
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Detalle de orden de compra
        </h1>
        <p className="text-sm text-slate-600">
          Consulta las líneas, costos y estado operativo de la orden.
        </p>
      </div>

      <CompraDetalle orden={data} canEdit={canEdit} />
    </div>
  );
}

export default function DetalleCompraPage({
  params,
}: DetalleCompraPageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando detalle de orden de compra...
        </div>
      }
    >
      <DetalleCompraContent params={params} />
    </Suspense>
  );
}
