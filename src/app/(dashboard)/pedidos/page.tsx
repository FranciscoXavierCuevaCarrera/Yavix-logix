import { Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import PedidosClient, { type PedidoVentaRow } from "./pedidos-client";

async function PedidosContent() {
  const user = await requirePageAuth([Rol.GERENTE, Rol.ADMIN, Rol.COMPRAS]);
  const canEdit = user.rol === Rol.ADMIN || user.rol === Rol.COMPRAS;

  const rawPedidos = await prisma.pedidoVenta.findMany({
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      codigo: true,
      clienteNombre: true,
      clienteDocumento: true,
      estado: true,
      transportista: true,
      guiaEnvio: true,
      createdAt: true,
      fechaDespacho: true,
      bodega: {
        select: { codigo: true, nombre: true },
      },
      creadoPor: {
        select: { nombre: true },
      },
      detalles: {
        select: {
          id: true,
          cantidad: true,
          precioUnitario: true,
          producto: {
            select: { sku: true, nombre: true, requiereSerie: true },
          },
        },
      },
    },
  });

  const pedidos: PedidoVentaRow[] = rawPedidos.map((p) => {
    const totalUnidades = p.detalles.reduce((sum, d) => sum + d.cantidad, 0);
    const montoTotal = p.detalles
      .reduce((sum, d) => sum + d.cantidad * Number(d.precioUnitario), 0)
      .toFixed(2);

    return {
      id: p.id,
      codigo: p.codigo,
      clienteNombre: p.clienteNombre,
      clienteDocumento: p.clienteDocumento,
      bodegaCodigo: p.bodega.codigo,
      bodegaNombre: p.bodega.nombre,
      creadoPorNombre: p.creadoPor.nombre,
      estado: p.estado,
      transportista: p.transportista,
      guiaEnvio: p.guiaEnvio,
      totalUnidades,
      montoTotal,
      createdAt: p.createdAt.toISOString(),
      fechaDespacho: p.fechaDespacho?.toISOString() ?? null,
      detalles: p.detalles.map((d) => ({
        id: d.id,
        sku: d.producto.sku,
        nombre: d.producto.nombre,
        requiereSerie: d.producto.requiereSerie,
        cantidad: d.cantidad,
      })),
    };
  });

  return <PedidosClient pedidos={pedidos} canEdit={canEdit} />;
}

export default function PedidosPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando pedidos de venta...
        </div>
      }
    >
      <PedidosContent />
    </Suspense>
  );
}
