import { Rol } from "@prisma/client";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import PedidoForm from "../pedido-form";

async function NuevoPedidoContent() {
  await requirePageAuth([Rol.ADMIN, Rol.COMPRAS]);

  const [bodegas, rawProductos] = await Promise.all([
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
        precioVenta: true,
      },
    }),
  ]);

  const productos = rawProductos.map((p) => ({
    ...p,
    precioVenta: p.precioVenta.toFixed(2),
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Nuevo pedido de venta
          </h1>
          <p className="text-sm text-slate-600">
            Valida saldo vendible en la bodega seleccionada y reserva accesorios automáticamente.
          </p>
        </div>
        <Link
          href="/pedidos"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          Volver a pedidos
        </Link>
      </div>

      <PedidoForm bodegas={bodegas} productos={productos} />
    </div>
  );
}

export default function NuevoPedidoPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando formulario de pedido...
        </div>
      }
    >
      <NuevoPedidoContent />
    </Suspense>
  );
}
