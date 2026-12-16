import { EstadoPedido, EstadoUnidad, Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import DespachosClient, {
  type DespachoPedidoItem,
} from "./despachos-client";

async function DespachosContent() {
  const user = await requirePageAuth([Rol.ADMIN, Rol.OPERADOR]);

  // LOPDP: nunca se selecciona clienteDocumento ni precios/costos para /despachos
  const rawPedidos = await prisma.pedidoVenta.findMany({
    where: {
      estado: {
        in: [EstadoPedido.PENDIENTE_DESPACHO, EstadoPedido.EN_PREPARACION],
      },
      ...(user.rol === Rol.OPERADOR && user.bodegaId
        ? { bodegaId: user.bodegaId }
        : {}),
    },
    orderBy: [{ createdAt: "asc" }],
    select: {
      id: true,
      codigo: true,
      estado: true,
      clienteNombre: true,
      clienteTelefono: true,
      clienteDireccion: true,
      fechaInicioPreparacion: true,
      createdAt: true,
      bodega: {
        select: { codigo: true, nombre: true },
      },
      detalles: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          productoId: true,
          cantidad: true,
          producto: {
            select: { sku: true, nombre: true, requiereSerie: true },
          },
        },
      },
      unidades: {
        where: { estado: EstadoUnidad.RESERVADO },
        select: {
          id: true,
          numeroSerie: true,
          productoId: true,
          producto: { select: { sku: true } },
        },
      },
    },
  });

  const pedidos: DespachoPedidoItem[] = rawPedidos.map((p) => ({
    id: p.id,
    codigo: p.codigo,
    estado: p.estado,
    bodegaCodigo: p.bodega.codigo,
    bodegaNombre: p.bodega.nombre,
    clienteNombre: p.clienteNombre,
    clienteTelefono: p.clienteTelefono,
    clienteDireccion: p.clienteDireccion,
    fechaInicioPreparacion: p.fechaInicioPreparacion?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
    detalles: p.detalles.map((d) => ({
      id: d.id,
      productoId: d.productoId,
      sku: d.producto.sku,
      nombre: d.producto.nombre,
      requiereSerie: d.producto.requiereSerie,
      cantidad: d.cantidad,
    })),
    unidadesReservadas: p.unidades.map((u) => ({
      id: u.id,
      numeroSerie: u.numeroSerie,
      productoId: u.productoId,
      sku: u.producto.sku,
    })),
  }));

  return (
    <DespachosClient
      pedidos={pedidos}
      bodegaAsignadaCodigo={user.bodegaCodigo}
    />
  );
}

export default function DespachosPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando módulo de despachos...
        </div>
      }
    >
      <DespachosContent />
    </Suspense>
  );
}
