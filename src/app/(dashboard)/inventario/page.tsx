import { Rol } from "@prisma/client";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth-guard";
import { puedeVerCostos } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import InventarioClient, {
  type InventarioAccesorioRow,
  type InventarioMovimientoAccesorioRow,
  type InventarioMovimientoUnidadRow,
  type InventarioUnidadRow,
} from "./inventario-client";

async function InventarioContent() {
  const user = await requirePageAuth();
  const canViewCosts = puedeVerCostos(user.rol);
  const canAdjust = user.rol === Rol.GERENTE || user.rol === Rol.ADMIN;

  const bodegaFilter =
    user.rol === Rol.OPERADOR && user.bodegaId
      ? { bodegaId: user.bodegaId }
      : {};

  const [rawUnidades, rawAccesorios, rawMovUnidades, rawMovAccesorios] =
    await Promise.all([
      prisma.unidadFisica.findMany({
        where: bodegaFilter,
        orderBy: [{ updatedAt: "desc" }],
        take: 300,
        select: {
          id: true,
          numeroSerie: true,
          imei1: true,
          imei2: true,
          estado: true,
          costoAdquisicion: canViewCosts,
          fechaIngreso: true,
          producto: {
            select: { sku: true, nombre: true, marca: true },
          },
          bodega: {
            select: { codigo: true, nombre: true },
          },
          ubicacion: {
            select: { codigo: true },
          },
        },
      }),
      prisma.stockAccesorio.findMany({
        where: bodegaFilter,
        orderBy: [
          { bodega: { codigo: "asc" } },
          { producto: { sku: "asc" } },
        ],
        select: {
          id: true,
          cantidadDisponible: true,
          cantidadReservada: true,
          updatedAt: true,
          producto: {
            select: {
              sku: true,
              nombre: true,
              marca: true,
              stockMinimo: true,
              costoPromedio: canViewCosts,
            },
          },
          bodega: {
            select: { codigo: true, nombre: true },
          },
        },
      }),
      prisma.historialMovimiento.findMany({
        where:
          user.rol === Rol.OPERADOR && user.bodegaId
            ? { unidadFisica: { bodegaId: user.bodegaId } }
            : undefined,
        orderBy: { createdAt: "desc" },
        take: 40,
        select: {
          id: true,
          accion: true,
          estadoAnterior: true,
          estadoNuevo: true,
          referencia: true,
          notas: true,
          createdAt: true,
          unidadFisica: {
            select: {
              numeroSerie: true,
              producto: { select: { sku: true } },
            },
          },
          usuario: {
            select: { nombre: true },
          },
        },
      }),
      prisma.movimientoAccesorio.findMany({
        where:
          user.rol === Rol.OPERADOR && user.bodegaId
            ? { stockAccesorio: { bodegaId: user.bodegaId } }
            : undefined,
        orderBy: { createdAt: "desc" },
        take: 40,
        select: {
          id: true,
          accion: true,
          cantidad: true,
          saldoResultante: true,
          referencia: true,
          notas: true,
          createdAt: true,
          stockAccesorio: {
            select: {
              bodega: { select: { codigo: true } },
              producto: { select: { sku: true, nombre: true } },
            },
          },
          usuario: {
            select: { nombre: true },
          },
        },
      }),
    ]);

  const unidades: InventarioUnidadRow[] = rawUnidades.map((u) => ({
    id: u.id,
    numeroSerie: u.numeroSerie,
    imei1: u.imei1,
    imei2: u.imei2,
    estado: u.estado,
    sku: u.producto.sku,
    productoNombre: u.producto.nombre,
    marca: u.producto.marca,
    bodegaCodigo: u.bodega.codigo,
    bodegaNombre: u.bodega.nombre,
    ubicacionCodigo: u.ubicacion?.codigo ?? null,
    fechaIngreso: u.fechaIngreso.toISOString(),
    ...(canViewCosts && u.costoAdquisicion
      ? { costoAdquisicion: u.costoAdquisicion.toFixed(2) }
      : {}),
  }));

  const accesorios: InventarioAccesorioRow[] = rawAccesorios.map((a) => ({
    id: a.id,
    sku: a.producto.sku,
    productoNombre: a.producto.nombre,
    marca: a.producto.marca,
    bodegaCodigo: a.bodega.codigo,
    bodegaNombre: a.bodega.nombre,
    cantidadDisponible: a.cantidadDisponible,
    cantidadReservada: a.cantidadReservada,
    stockMinimo: a.producto.stockMinimo,
    ...(canViewCosts && a.producto.costoPromedio
      ? { costoPromedio: a.producto.costoPromedio.toFixed(2) }
      : {}),
  }));

  const movimientosUnidades: InventarioMovimientoUnidadRow[] =
    rawMovUnidades.map((m) => ({
      id: m.id,
      numeroSerie: m.unidadFisica.numeroSerie,
      sku: m.unidadFisica.producto.sku,
      accion: m.accion,
      estadoAnterior: m.estadoAnterior,
      estadoNuevo: m.estadoNuevo,
      referencia: m.referencia,
      notas: m.notas,
      usuarioNombre: m.usuario.nombre,
      createdAt: m.createdAt.toISOString(),
    }));

  const movimientosAccesorios: InventarioMovimientoAccesorioRow[] =
    rawMovAccesorios.map((m) => ({
      id: m.id,
      sku: m.stockAccesorio.producto.sku,
      productoNombre: m.stockAccesorio.producto.nombre,
      bodegaCodigo: m.stockAccesorio.bodega.codigo,
      accion: m.accion,
      cantidad: m.cantidad,
      saldoResultante: m.saldoResultante,
      referencia: m.referencia,
      notas: m.notas,
      usuarioNombre: m.usuario.nombre,
      createdAt: m.createdAt.toISOString(),
    }));

  return (
    <InventarioClient
      unidades={unidades}
      accesorios={accesorios}
      movimientosUnidades={movimientosUnidades}
      movimientosAccesorios={movimientosAccesorios}
      canViewCosts={canViewCosts}
      canAdjust={canAdjust}
      bodegaAsignadaCodigo={user.bodegaCodigo}
    />
  );
}

export default function InventarioPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Cargando inventario y trazabilidad...
        </div>
      }
    >
      <InventarioContent />
    </Suspense>
  );
}
