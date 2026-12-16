import { EstadoOrdenCompra, Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import RecepcionClient, {
  type RecepcionOrdenData,
} from "./recepcion-client";

async function RecepcionContent() {
  const user = await requirePageAuth([Rol.ADMIN, Rol.OPERADOR]);

  const rawOrdenes = await prisma.ordenCompra.findMany({
    where: {
      estado: {
        in: [EstadoOrdenCompra.APROBADA, EstadoOrdenCompra.PARCIAL],
      },
      ...(user.rol === Rol.OPERADOR && user.bodegaId
        ? { bodegaDestinoId: user.bodegaId }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      codigo: true,
      estado: true,
      proveedor: {
        select: { ruc: true, razonSocial: true },
      },
      bodegaDestino: {
        select: {
          id: true,
          codigo: true,
          nombre: true,
          ubicaciones: {
            orderBy: { codigo: "asc" },
            select: { id: true, codigo: true },
          },
        },
      },
      detalles: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          productoId: true,
          cantidadOrdenada: true,
          cantidadRecibida: true,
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

  // Sin costos en la carga para minimizar exposición al OPERADOR
  const ordenes: RecepcionOrdenData[] = rawOrdenes.map((oc) => ({
    id: oc.id,
    codigo: oc.codigo,
    estado: oc.estado,
    proveedorNombre: oc.proveedor.razonSocial,
    bodegaCodigo: oc.bodegaDestino.codigo,
    bodegaNombre: oc.bodegaDestino.nombre,
    ubicaciones: oc.bodegaDestino.ubicaciones,
    detalles: oc.detalles.map((d) => ({
      id: d.id,
      productoId: d.productoId,
      sku: d.producto.sku,
      nombre: d.producto.nombre,
      marca: d.producto.marca,
      requiereSerie: d.producto.requiereSerie,
      cantidadOrdenada: d.cantidadOrdenada,
      cantidadRecibida: d.cantidadRecibida,
    })),
  }));

  return (
    <RecepcionClient
      ordenes={ordenes}
      bodegaAsignadaCodigo={user.bodegaCodigo}
    />
  );
}

export default function RecepcionPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando módulo de recepción...
        </div>
      }
    >
      <RecepcionContent />
    </Suspense>
  );
}
