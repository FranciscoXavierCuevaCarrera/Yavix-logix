import { EstadoUnidad, Prisma, TipoMovimiento } from "@prisma/client";
import { prisma } from "../db";
import {
  ajustarStockAccesorioSchema,
  bajaUnidadSchema,
  ingresarUnidadSchema,
  operacionAccesorioSchema,
  rmaUnidadSchema,
  trasladarUnidadSchema,
  type AjustarStockAccesorioInput,
  type BajaUnidadInput,
  type IngresarUnidadInput,
  type OperacionAccesorioInput,
  type RmaUnidadInput,
  type TrasladarUnidadInput,
} from "../validators/inventory";

export async function ingresarUnidadSerializada(input: IngresarUnidadInput) {
  const data = ingresarUnidadSchema.parse(input);
  const producto = await prisma.producto.findUnique({ where: { id: data.productoId } });
  if (!producto) throw new Error("Producto no encontrado");
  if (!producto.esSerializado) throw new Error("Este producto no es serializado");

  return prisma.$transaction(async (tx) => {
    const unidad = await tx.unidadFisica.create({
      data: {
        serial: data.serial,
        imei: data.imei,
        estado: EstadoUnidad.DISPONIBLE,
        costoUnitario: new Prisma.Decimal(data.costoUnitario),
        productoId: data.productoId,
        bodegaId: data.bodegaId,
        ubicacionId: data.ubicacionId,
        proveedorId: data.proveedorId,
      },
    });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.INGRESO,
        cantidad: 1,
        estadoNuevo: EstadoUnidad.DISPONIBLE,
        bodegaDestinoId: data.bodegaId,
        referenciaTipo: data.referenciaTipo,
        referenciaId: data.referenciaId,
        observacion: data.observacion,
        unidadFisicaId: unidad.id,
        productoId: data.productoId,
        usuarioId: data.usuarioId,
      },
    });
    return unidad;
  });
}

export async function reservarUnidad(unidadId: string, usuarioId: string, referenciaId?: string, observacion?: string) {
  return prisma.$transaction(async (tx) => {
    const u = await tx.unidadFisica.findUnique({ where: { id: unidadId } });
    if (!u) throw new Error("Unidad fisica no encontrada");
    if (u.estado !== EstadoUnidad.DISPONIBLE) throw new Error(`No se puede reservar en estado ${u.estado}`);

    const act = await tx.unidadFisica.update({ where: { id: unidadId }, data: { estado: EstadoUnidad.RESERVADA } });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.RESERVA,
        cantidad: 1,
        estadoAnterior: u.estado,
        estadoNuevo: EstadoUnidad.RESERVADA,
        bodegaOrigenId: u.bodegaId,
        referenciaTipo: "RESERVA",
        referenciaId,
        observacion,
        unidadFisicaId: u.id,
        productoId: u.productoId,
        usuarioId,
      },
    });
    return act;
  });
}

export async function liberarReservaUnidad(unidadId: string, usuarioId: string, observacion?: string) {
  return prisma.$transaction(async (tx) => {
    const u = await tx.unidadFisica.findUnique({ where: { id: unidadId } });
    if (!u) throw new Error("Unidad fisica no encontrada");
    if (u.estado !== EstadoUnidad.RESERVADA) throw new Error(`Solo se libera una unidad RESERVADA (actual: ${u.estado})`);

    const act = await tx.unidadFisica.update({ where: { id: unidadId }, data: { estado: EstadoUnidad.DISPONIBLE } });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.LIBERACION_RESERVA,
        cantidad: 1,
        estadoAnterior: u.estado,
        estadoNuevo: EstadoUnidad.DISPONIBLE,
        bodegaOrigenId: u.bodegaId,
        observacion,
        unidadFisicaId: u.id,
        productoId: u.productoId,
        usuarioId,
      },
    });
    return act;
  });
}

export async function despacharUnidad(unidadId: string, usuarioId: string, referenciaId?: string, observacion?: string) {
  return prisma.$transaction(async (tx) => {
    const u = await tx.unidadFisica.findUnique({ where: { id: unidadId } });
    if (!u) throw new Error("Unidad fisica no encontrada");
    if (u.estado !== EstadoUnidad.DISPONIBLE && u.estado !== EstadoUnidad.RESERVADA) {
      throw new Error(`No se puede despachar en estado ${u.estado}`);
    }
    const act = await tx.unidadFisica.update({ where: { id: unidadId }, data: { estado: EstadoUnidad.DESPACHADA } });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.DESPACHO,
        cantidad: 1,
        estadoAnterior: u.estado,
        estadoNuevo: EstadoUnidad.DESPACHADA,
        bodegaOrigenId: u.bodegaId,
        referenciaTipo: "DESPACHO",
        referenciaId,
        observacion,
        unidadFisicaId: u.id,
        productoId: u.productoId,
        usuarioId,
      },
    });
    return act;
  });
}

export async function trasladarUnidad(input: TrasladarUnidadInput) {
  const data = trasladarUnidadSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const u = await tx.unidadFisica.findUnique({ where: { id: data.unidadId } });
    if (!u) throw new Error("Unidad fisica no encontrada");
    if (u.estado !== EstadoUnidad.DISPONIBLE) {
      throw new Error(`Solo se pueden trasladar unidades DISPONIBLES (actual: ${u.estado})`);
    }
    if (u.bodegaId === data.bodegaDestinoId) throw new Error("La bodega destino debe ser distinta");

    const origen = u.bodegaId;
    const act = await tx.unidadFisica.update({
      where: { id: u.id },
      data: { bodegaId: data.bodegaDestinoId, ubicacionId: data.ubicacionDestinoId ?? null },
    });
    await tx.historialMovimiento.createMany({
      data: [
        {
          tipo: TipoMovimiento.TRASLADO_SALIDA,
          cantidad: 1,
          estadoAnterior: u.estado,
          estadoNuevo: u.estado,
          bodegaOrigenId: origen,
          bodegaDestinoId: data.bodegaDestinoId,
          referenciaTipo: "TRASLADO",
          referenciaId: data.referenciaId,
          observacion: data.observacion,
          unidadFisicaId: u.id,
          productoId: u.productoId,
          usuarioId: data.usuarioId,
        },
        {
          tipo: TipoMovimiento.TRASLADO_ENTRADA,
          cantidad: 1,
          estadoAnterior: u.estado,
          estadoNuevo: u.estado,
          bodegaOrigenId: origen,
          bodegaDestinoId: data.bodegaDestinoId,
          referenciaTipo: "TRASLADO",
          referenciaId: data.referenciaId,
          observacion: data.observacion,
          unidadFisicaId: u.id,
          productoId: u.productoId,
          usuarioId: data.usuarioId,
        },
      ],
    });
    return act;
  });
}

export async function enviarUnidadARma(input: RmaUnidadInput) {
  const data = rmaUnidadSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const u = await tx.unidadFisica.findUnique({ where: { id: data.unidadId } });
    if (!u) throw new Error("Unidad fisica no encontrada");
    if (u.estado !== EstadoUnidad.DESPACHADA && u.estado !== EstadoUnidad.DISPONIBLE) {
      throw new Error(`No se puede enviar a RMA desde estado ${u.estado}`);
    }
    const act = await tx.unidadFisica.update({ where: { id: u.id }, data: { estado: EstadoUnidad.EN_RMA } });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.DEVOLUCION_RMA,
        cantidad: 1,
        estadoAnterior: u.estado,
        estadoNuevo: EstadoUnidad.EN_RMA,
        bodegaDestinoId: u.bodegaId,
        referenciaTipo: "RMA",
        referenciaId: data.referenciaId,
        observacion: data.observacion,
        unidadFisicaId: u.id,
        productoId: u.productoId,
        usuarioId: data.usuarioId,
      },
    });
    return act;
  });
}

export async function reingresarUnidadDesdeRma(input: TrasladarUnidadInput) {
  const data = trasladarUnidadSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const u = await tx.unidadFisica.findUnique({ where: { id: data.unidadId } });
    if (!u) throw new Error("Unidad fisica no encontrada");
    if (u.estado !== EstadoUnidad.EN_RMA) {
      throw new Error(`Solo se pueden reingresar unidades EN_RMA (actual: ${u.estado})`);
    }
    const act = await tx.unidadFisica.update({
      where: { id: u.id },
      data: {
        estado: EstadoUnidad.DISPONIBLE,
        bodegaId: data.bodegaDestinoId,
        ubicacionId: data.ubicacionDestinoId ?? null,
      },
    });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.INGRESO,
        cantidad: 1,
        estadoAnterior: EstadoUnidad.EN_RMA,
        estadoNuevo: EstadoUnidad.DISPONIBLE,
        bodegaDestinoId: data.bodegaDestinoId,
        referenciaTipo: "REINGRESO_RMA",
        referenciaId: data.referenciaId,
        observacion: data.observacion,
        unidadFisicaId: u.id,
        productoId: u.productoId,
        usuarioId: data.usuarioId,
      },
    });
    return act;
  });
}

export async function darDeBajaUnidad(input: BajaUnidadInput) {
  const data = bajaUnidadSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const u = await tx.unidadFisica.findUnique({ where: { id: data.unidadId } });
    if (!u) throw new Error("Unidad fisica no encontrada");
    if (u.estado !== EstadoUnidad.DISPONIBLE && u.estado !== EstadoUnidad.EN_RMA) {
      throw new Error(`Solo se puede dar de baja una unidad DISPONIBLE o EN_RMA (actual: ${u.estado})`);
    }
    const act = await tx.unidadFisica.update({ where: { id: u.id }, data: { estado: EstadoUnidad.BAJA } });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.BAJA,
        cantidad: 1,
        estadoAnterior: u.estado,
        estadoNuevo: EstadoUnidad.BAJA,
        bodegaOrigenId: u.bodegaId,
        referenciaTipo: "BAJA",
        referenciaId: data.referenciaId,
        observacion: data.motivo,
        unidadFisicaId: u.id,
        productoId: u.productoId,
        usuarioId: data.usuarioId,
      },
    });
    return act;
  });
}

export async function ajustarStockAccesorio(input: AjustarStockAccesorioInput) {
  const data = ajustarStockAccesorioSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const producto = await tx.producto.findUnique({ where: { id: data.productoId } });
    if (!producto) throw new Error("Producto no encontrado");
    if (producto.esSerializado) throw new Error("Este producto es serializado");

    const existente = await tx.stockAccesorio.findFirst({
      where: { productoId: data.productoId, bodegaId: data.bodegaId, ubicacionId: data.ubicacionId ?? null },
    });
    const nuevaCantidad = (existente?.cantidadDisponible ?? 0) + data.deltaDisponible;
    if (nuevaCantidad < 0) throw new Error("Stock insuficiente para realizar el ajuste");

    const stock = existente
      ? await tx.stockAccesorio.update({ where: { id: existente.id }, data: { cantidadDisponible: nuevaCantidad } })
      : await tx.stockAccesorio.create({
          data: {
            productoId: data.productoId,
            bodegaId: data.bodegaId,
            ubicacionId: data.ubicacionId ?? null,
            cantidadDisponible: nuevaCantidad,
          },
        });

    await tx.historialMovimiento.create({
      data: {
        tipo: data.tipo,
        cantidad: Math.abs(data.deltaDisponible),
        bodegaOrigenId: data.deltaDisponible < 0 ? data.bodegaId : null,
        bodegaDestinoId: data.deltaDisponible > 0 ? data.bodegaId : null,
        referenciaTipo: data.referenciaTipo,
        referenciaId: data.referenciaId,
        observacion: data.observacion,
        productoId: data.productoId,
        usuarioId: data.usuarioId,
      },
    });
    return stock;
  });
}

export async function reservarStockAccesorio(input: OperacionAccesorioInput) {
  const data = operacionAccesorioSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const stock = await tx.stockAccesorio.findFirst({
      where: { productoId: data.productoId, bodegaId: data.bodegaId, ubicacionId: data.ubicacionId ?? null },
    });
    if (!stock || stock.cantidadDisponible < data.cantidad) {
      throw new Error("Stock disponible insuficiente para reservar accesorios");
    }
    const act = await tx.stockAccesorio.update({
      where: { id: stock.id },
      data: {
        cantidadDisponible: { decrement: data.cantidad },
        cantidadReservada: { increment: data.cantidad },
      },
    });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.RESERVA,
        cantidad: data.cantidad,
        bodegaOrigenId: data.bodegaId,
        referenciaTipo: data.referenciaTipo ?? "RESERVA",
        referenciaId: data.referenciaId,
        observacion: data.observacion,
        productoId: data.productoId,
        usuarioId: data.usuarioId,
      },
    });
    return act;
  });
}

export async function liberarReservaAccesorio(input: OperacionAccesorioInput) {
  const data = operacionAccesorioSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const stock = await tx.stockAccesorio.findFirst({
      where: { productoId: data.productoId, bodegaId: data.bodegaId, ubicacionId: data.ubicacionId ?? null },
    });
    if (!stock || stock.cantidadReservada < data.cantidad) {
      throw new Error("Stock reservado insuficiente para liberar");
    }
    const act = await tx.stockAccesorio.update({
      where: { id: stock.id },
      data: {
        cantidadReservada: { decrement: data.cantidad },
        cantidadDisponible: { increment: data.cantidad },
      },
    });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.LIBERACION_RESERVA,
        cantidad: data.cantidad,
        bodegaOrigenId: data.bodegaId,
        referenciaTipo: data.referenciaTipo ?? "LIBERACION_RESERVA",
        referenciaId: data.referenciaId,
        observacion: data.observacion,
        productoId: data.productoId,
        usuarioId: data.usuarioId,
      },
    });
    return act;
  });
}

export async function despacharStockReservadoAccesorio(input: OperacionAccesorioInput) {
  const data = operacionAccesorioSchema.parse(input);
  return prisma.$transaction(async (tx) => {
    const stock = await tx.stockAccesorio.findFirst({
      where: { productoId: data.productoId, bodegaId: data.bodegaId, ubicacionId: data.ubicacionId ?? null },
    });
    if (!stock || stock.cantidadReservada < data.cantidad) {
      throw new Error("Stock reservado insuficiente para despachar");
    }
    const act = await tx.stockAccesorio.update({
      where: { id: stock.id },
      data: { cantidadReservada: { decrement: data.cantidad } },
    });
    await tx.historialMovimiento.create({
      data: {
        tipo: TipoMovimiento.DESPACHO,
        cantidad: data.cantidad,
        bodegaOrigenId: data.bodegaId,
        referenciaTipo: data.referenciaTipo ?? "DESPACHO",
        referenciaId: data.referenciaId,
        observacion: data.observacion,
        productoId: data.productoId,
        usuarioId: data.usuarioId,
      },
    });
    return act;
  });
}

export async function obtenerResumenStockPorProducto(productoId: string) {
  const producto = await prisma.producto.findUnique({ where: { id: productoId } });
  if (!producto) throw new Error("Producto no encontrado");

  if (producto.esSerializado) {
    const conteo = await prisma.unidadFisica.groupBy({
      by: ["bodegaId", "estado"],
      where: { productoId },
      _count: { _all: true },
    });
    return { producto, tipo: "SERIALIZADO" as const, detalle: conteo };
  }
  const stocks = await prisma.stockAccesorio.findMany({
    where: { productoId },
    include: { bodega: true, ubicacion: true },
  });
  return { producto, tipo: "ACCESORIO" as const, detalle: stocks };
}

export async function obtenerAlertasStockBajo() {
  const productos = await prisma.producto.findMany({
    where: { activo: true },
    include: {
      unidades: { where: { estado: EstadoUnidad.DISPONIBLE }, select: { id: true } },
      stocks: { select: { cantidadDisponible: true } },
    },
  });

  return productos
    .map((p) => {
      const disponible = p.esSerializado
        ? p.unidades.length
        : p.stocks.reduce((acc, s) => acc + s.cantidadDisponible, 0);
      return {
        productoId: p.id,
        sku: p.sku,
        nombre: p.nombre,
        esSerializado: p.esSerializado,
        stockMinimo: p.stockMinimo,
        disponible,
        deficit: Math.max(0, p.stockMinimo - disponible),
      };
    })
    .filter((item) => item.disponible <= item.stockMinimo);
}