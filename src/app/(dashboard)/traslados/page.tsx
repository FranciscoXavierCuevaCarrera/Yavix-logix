import { Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import TrasladosClient, {
  type TrasladoBodegaOption,
  type TrasladoOrdenRow,
  type TrasladoProductoOption,
} from "./traslados-client";

async function TrasladosContent() {
  const user = await requirePageAuth([Rol.GERENTE, Rol.ADMIN, Rol.OPERADOR]);
  const canEdit = user.rol === Rol.ADMIN || user.rol === Rol.OPERADOR;

  const [rawTraslados, rawBodegas, rawProductos] = await Promise.all([
    prisma.ordenTraslado.findMany({
      where:
        user.rol === Rol.OPERADOR && user.bodegaId
          ? {
              OR: [
                { bodegaOrigenId: user.bodegaId },
                { bodegaDestinoId: user.bodegaId },
              ],
            }
          : undefined,
      orderBy: [{ createdAt: "desc" }],
      select: {
        id: true,
        codigo: true,
        estado: true,
        bodegaOrigenId: true,
        bodegaDestinoId: true,
        observaciones: true,
        fechaEnvio: true,
        fechaRecepcion: true,
        createdAt: true,
        bodegaOrigen: {
          select: { id: true, codigo: true, nombre: true },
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
        creadoPor: { select: { nombre: true } },
        recibidoPor: { select: { nombre: true } },
        detalles: {
          orderBy: { id: "asc" },
          select: {
            id: true,
            productoId: true,
            cantidad: true,
            cantidadRecibida: true,
            producto: {
              select: { sku: true, nombre: true, requiereSerie: true },
            },
          },
        },
      },
    }),
    prisma.bodega.findMany({
      where: { activa: true },
      orderBy: { codigo: "asc" },
      select: {
        id: true,
        codigo: true,
        nombre: true,
        ubicaciones: {
          orderBy: { codigo: "asc" },
          select: { id: true, codigo: true },
        },
      },
    }),
    prisma.producto.findMany({
      where: { activo: true },
      orderBy: { sku: "asc" },
      select: {
        id: true,
        sku: true,
        nombre: true,
        requiereSerie: true,
      },
    }),
  ]);

  const codigos = rawTraslados.map((t) => t.codigo);
  const movsSalida =
    codigos.length > 0
      ? await prisma.historialMovimiento.findMany({
          where: {
            referencia: { in: codigos },
            accion: "TRASLADO_SALIDA",
          },
          select: {
            referencia: true,
            unidadFisica: {
              select: {
                numeroSerie: true,
                producto: { select: { sku: true } },
              },
            },
          },
        })
      : [];

  const seriesPorCodigo = new Map<string, { numeroSerie: string; sku: string }[]>();
  for (const m of movsSalida) {
    if (!m.referencia) continue;
    const list = seriesPorCodigo.get(m.referencia) ?? [];
    list.push({
      numeroSerie: m.unidadFisica.numeroSerie,
      sku: m.unidadFisica.producto.sku,
    });
    seriesPorCodigo.set(m.referencia, list);
  }

  const traslados: TrasladoOrdenRow[] = rawTraslados.map((t) => ({
    id: t.id,
    codigo: t.codigo,
    estado: t.estado,
    bodegaOrigenId: t.bodegaOrigenId,
    bodegaOrigenCodigo: t.bodegaOrigen.codigo,
    bodegaOrigenNombre: t.bodegaOrigen.nombre,
    bodegaDestinoId: t.bodegaDestinoId,
    bodegaDestinoCodigo: t.bodegaDestino.codigo,
    bodegaDestinoNombre: t.bodegaDestino.nombre,
    ubicacionesDestino: t.bodegaDestino.ubicaciones,
    creadoPorNombre: t.creadoPor.nombre,
    recibidoPorNombre: t.recibidoPor?.nombre ?? null,
    observaciones: t.observaciones,
    fechaEnvio: t.fechaEnvio?.toISOString() ?? null,
    fechaRecepcion: t.fechaRecepcion?.toISOString() ?? null,
    createdAt: t.createdAt.toISOString(),
    detalles: t.detalles.map((d) => ({
      id: d.id,
      productoId: d.productoId,
      sku: d.producto.sku,
      nombreProducto: d.producto.nombre,
      requiereSerie: d.producto.requiereSerie,
      cantidad: d.cantidad,
      cantidadRecibida: d.cantidadRecibida,
    })),
    seriesDespachadas: seriesPorCodigo.get(t.codigo) ?? [],
  }));

  const bodegas: TrasladoBodegaOption[] = rawBodegas;
  const productos: TrasladoProductoOption[] = rawProductos;

  return (
    <TrasladosClient
      traslados={traslados}
      bodegas={bodegas}
      productos={productos}
      canEdit={canEdit}
      userBodegaId={user.rol === Rol.OPERADOR ? user.bodegaId : null}
      userBodegaCodigo={user.bodegaCodigo}
    />
  );
}

export default function TrasladosPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando traslados entre bodegas...
        </div>
      }
    >
      <TrasladosContent />
    </Suspense>
  );
}
