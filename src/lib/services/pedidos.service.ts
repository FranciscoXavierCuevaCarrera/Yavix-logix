"use server";

import { z } from "zod";
import { puedeVerModulo } from "@/lib/permissions";
import { obtenerSesionActual, type SesionActual } from "@/lib/session";
import {
  normalizarSerie,
  obtenerAlmacenMock,
  type AlmacenMock,
} from "@/lib/server/almacen-mock";
import { obtenerProductoPorId } from "@/lib/services/productos.service";
import { bodegasMock } from "@/types/bodega";
import type {
  EstadoPedido,
  Pedido,
  PedidoDespacho,
  PedidoInput,
  ResumenDespacho,
} from "@/types/pedido";

const esquemaCrearPedido = z.object({
  clienteNombre: z.string().trim().min(1, "Ingresa el nombre del cliente."),
  clienteDocumento: z.string().trim().min(1, "Ingresa el documento del cliente."),
  clienteTelefono: z.string().trim(),
  clienteDireccion: z.string().trim().min(1, "Ingresa la dirección del cliente."),
  clienteCiudad: z.string().trim().min(1, "Ingresa la ciudad del cliente."),
  bodegaId: z.string().trim().optional(),
  productoId: z.string().trim().min(1, "Selecciona un producto."),
  cantidad: z.number().int("La cantidad debe ser entera.").positive("La cantidad debe ser mayor que cero."),
});

const esquemaId = z.string().trim().min(1, "El identificador del pedido es obligatorio.");

const esquemaConfirmarDespacho = z.object({
  pedidoId: z.string().trim().min(1, "Selecciona un pedido."),
  transportista: z.string().trim().min(1, "Ingresa el nombre del transportista."),
  guia: z.string().trim().min(1, "Ingresa el número de guía."),
  series: z.array(z.string()).optional(),
  cantidadAccesorios: z
    .number()
    .int("La cantidad debe ser un número entero.")
    .positive("La cantidad a despachar debe ser mayor que cero.")
    .optional(),
});

async function requerirSesion(): Promise<SesionActual> {
  const sesion = await obtenerSesionActual();
  if (!sesion) {
    throw new Error("Sesión no válida. Inicia sesión nuevamente.");
  }
  return sesion;
}

function verificarPermisoBodegaDespacho(sesion: SesionActual, pedido: Pedido): void {
  if (!puedeVerModulo(sesion.rol, "despachos")) {
    throw new Error("No tienes permisos para realizar operaciones de despacho.");
  }

  if (sesion.rol === "OPERADOR") {
    if (!sesion.bodegaId || pedido.bodegaId !== sesion.bodegaId) {
      throw new Error("No tienes autorización para operar pedidos de otra bodega.");
    }
  }
}

function calcularPendientesPorEscanear(
  almacen: AlmacenMock,
  productoId: string,
  bodegaId: string
): number {
  return almacen.pedidos
    .filter(
      (item) =>
        item.productoId === productoId &&
        item.bodegaId === bodegaId &&
        (item.estado === "PENDIENTE_DESPACHO" || item.estado === "EN_PREPARACION")
    )
    .reduce((acumulado, item) => {
      const reservadas = almacen.unidades.filter(
        (unidad) =>
          unidad.pedidoVentaId === item.id && unidad.estado === "RESERVADO"
      ).length;
      return acumulado + Math.max(0, item.cantidad - reservadas);
    }, 0);
}

function proyectarPedidoDespacho(
  pedido: Pedido,
  almacen: AlmacenMock,
  requiereSerie: boolean
): PedidoDespacho {
  const seriesReservadas = almacen.unidades
    .filter(
      (unidad) =>
        unidad.pedidoVentaId === pedido.id && unidad.estado === "RESERVADO"
    )
    .map((unidad) => normalizarSerie(unidad.numeroSerie));

  const stockAccesorio = !requiereSerie
    ? almacen.stockAccesorios.find(
        (item) =>
          item.productoId === pedido.productoId &&
          item.bodegaId === pedido.bodegaId
      )
    : undefined;

  return {
    id: pedido.id,
    codigo: pedido.codigo,
    bodegaId: pedido.bodegaId,
    clienteNombre: pedido.clienteNombre,
    clienteTelefono: pedido.clienteTelefono,
    clienteCiudad: pedido.clienteCiudad,
    productoId: pedido.productoId,
    productoSku: pedido.productoSku,
    productoNombre: pedido.productoNombre,
    requiereSerie,
    cantidad: pedido.cantidad,
    estado: pedido.estado,
    fechaCreacion: pedido.fechaCreacion,
    fechaInicioPreparacion: pedido.fechaInicioPreparacion,
    transportista: pedido.transportista,
    guiaEnvio: pedido.guiaEnvio,
    fechaDespacho: pedido.fechaDespacho,
    seriesReservadas,
    stockDisponibleBodega: stockAccesorio?.cantidadDisponible,
    stockReservadoBodega: stockAccesorio?.cantidadReservada,
  };
}

function liberarReservasDePedido(
  almacen: AlmacenMock,
  pedido: Pedido,
  requiereSerie: boolean
): void {
  for (const unidad of almacen.unidades) {
    if (unidad.pedidoVentaId === pedido.id && unidad.estado === "RESERVADO") {
      unidad.estado = "DISPONIBLE";
      unidad.pedidoVentaId = null;
    }
  }

  if (!requiereSerie) {
    const stock = almacen.stockAccesorios.find(
      (item) =>
        item.productoId === pedido.productoId &&
        item.bodegaId === pedido.bodegaId
    );
    if (stock) {
      const aLiberar = Math.min(pedido.cantidad, stock.cantidadReservada);
      stock.cantidadReservada -= aLiberar;
      stock.cantidadDisponible += aLiberar;
    }
  }
}

async function ejecutarConfirmacionDespacho(
  sesion: SesionActual,
  entrada: {
    pedidoId: string;
    transportista: string;
    guia: string;
    series?: string[];
    cantidadAccesorios?: number;
  }
): Promise<{ pedidoActualizado: Pedido; resumen: ResumenDespacho }> {
  const validacion = esquemaConfirmarDespacho.safeParse(entrada);
  if (!validacion.success) {
    throw new Error(
      validacion.error.issues[0]?.message ?? "Datos de despacho inválidos."
    );
  }

  const { pedidoId, transportista, guia, series, cantidadAccesorios } =
    validacion.data;
  const almacen = obtenerAlmacenMock();
  const pedido = almacen.pedidos.find((item) => item.id === pedidoId);

  if (!pedido) {
    throw new Error("No se encontró el pedido.");
  }

  verificarPermisoBodegaDespacho(sesion, pedido);

  if (pedido.estado === "DESPACHADO") {
    throw new Error("Este pedido ya fue despachado anteriormente.");
  }

  if (pedido.estado !== "EN_PREPARACION") {
    throw new Error("El pedido debe estar en preparación para despacharse.");
  }

  const producto = await obtenerProductoPorId(pedido.productoId);
  if (!producto) {
    throw new Error("El producto del pedido no existe.");
  }

  let seriesDespachadas: string[] = [];

  if (producto.requiereSerie) {
    const seriesNormalizadas = (series ?? [])
      .map((codigo) => normalizarSerie(codigo))
      .filter((codigo) => codigo.length > 0);

    if (seriesNormalizadas.length !== pedido.cantidad) {
      throw new Error(
        `Debes escanear exactamente ${pedido.cantidad} unidad(es).`
      );
    }

    const codigosUnicos = new Set(seriesNormalizadas);
    if (codigosUnicos.size !== seriesNormalizadas.length) {
      throw new Error("Hay series duplicadas en el listado de despacho.");
    }

    const reservadas = almacen.unidades.filter(
      (unidad) =>
        unidad.pedidoVentaId === pedido.id && unidad.estado === "RESERVADO"
    );

    if (reservadas.length !== pedido.cantidad) {
      throw new Error(
        `El pedido tiene ${reservadas.length} unidad(es) reservada(s), se requieren ${pedido.cantidad}.`
      );
    }

    const unidadesParaDespacho = seriesNormalizadas.map((codigo) => {
      const unidad = reservadas.find(
        (item) =>
          normalizarSerie(item.numeroSerie) === codigo ||
          (item.imei !== null && normalizarSerie(item.imei) === codigo)
      );

      if (!unidad) {
        const unidadEnAlmacen = almacen.unidades.find(
          (item) =>
            normalizarSerie(item.numeroSerie) === codigo ||
            (item.imei !== null && normalizarSerie(item.imei) === codigo)
        );
        if (unidadEnAlmacen?.estado === "DESPACHADO") {
          throw new Error(`La unidad ${codigo} ya fue despachada anteriormente.`);
        }
        throw new Error(
          `La unidad ${codigo} no está reservada para este pedido.`
        );
      }

      if (unidad.productoId !== pedido.productoId) {
        throw new Error(`La unidad ${codigo} no pertenece al producto del pedido.`);
      }

      if (unidad.bodegaId !== pedido.bodegaId) {
        throw new Error(`La unidad ${codigo} no corresponde a la bodega autorizada.`);
      }

      return unidad;
    });

    const idsUnicos = new Set(unidadesParaDespacho.map((u) => u.id));
    if (idsUnicos.size !== pedido.cantidad) {
      throw new Error("No se puede despachar la misma unidad dos veces.");
    }

    for (const unidad of unidadesParaDespacho) {
      unidad.estado = "DESPACHADO";
    }

    seriesDespachadas = unidadesParaDespacho.map((u) =>
      normalizarSerie(u.numeroSerie)
    );
  } else {
    const cantidadSolicitada = cantidadAccesorios ?? pedido.cantidad;

    if (!Number.isInteger(cantidadSolicitada) || cantidadSolicitada <= 0) {
      throw new Error("Ingresa una cantidad válida mayor que cero.");
    }

    if (cantidadSolicitada !== pedido.cantidad) {
      throw new Error(
        `La cantidad a despachar (${cantidadSolicitada}) debe coincidir con la cantidad del pedido (${pedido.cantidad}).`
      );
    }

    const stock = almacen.stockAccesorios.find(
      (item) =>
        item.productoId === pedido.productoId &&
        item.bodegaId === pedido.bodegaId
    );

    if (!stock) {
      throw new Error("No existe registro de stock para este accesorio en la bodega.");
    }

    if (stock.cantidadReservada < cantidadSolicitada) {
      throw new Error(
        `No existe suficiente stock reservado para este pedido (reservado: ${stock.cantidadReservada}, solicitado: ${cantidadSolicitada}).`
      );
    }

    stock.cantidadReservada -= cantidadSolicitada;
  }

  const fechaDespacho = new Date().toISOString();
  pedido.estado = "DESPACHADO";
  pedido.transportista = transportista;
  pedido.guiaEnvio = guia;
  pedido.fechaDespacho = fechaDespacho;
  pedido.despachadoPorId = sesion.usuarioId;

  const resumen: ResumenDespacho = {
    pedidoId: pedido.id,
    pedidoCodigo: pedido.codigo,
    productoNombre: pedido.productoNombre,
    productoSku: pedido.productoSku,
    requiereSerie: producto.requiereSerie,
    cantidad: pedido.cantidad,
    transportista,
    guiaEnvio: guia,
    series: seriesDespachadas,
    fechaDespacho,
  };

  return {
    pedidoActualizado: { ...pedido },
    resumen,
  };
}

export async function obtenerPedidos(): Promise<Pedido[]> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "pedidos")) {
    throw new Error("No tienes permisos para consultar todos los pedidos.");
  }

  const almacen = obtenerAlmacenMock();
  return almacen.pedidos.map((pedido) => ({ ...pedido }));
}

export async function crearPedido(datos: PedidoInput): Promise<Pedido> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "pedidos")) {
    throw new Error("No tienes permisos para crear pedidos.");
  }

  const validacion = esquemaCrearPedido.safeParse(datos);
  if (!validacion.success) {
    throw new Error(
      validacion.error.issues[0]?.message ?? "Datos del pedido inválidos."
    );
  }

  const limpios = validacion.data;
  const bodegaId = limpios.bodegaId || "bod-001";

  if (!bodegasMock.some((bodega) => bodega.id === bodegaId && bodega.activa)) {
    throw new Error("La bodega seleccionada no existe o está inactiva.");
  }

  const producto = await obtenerProductoPorId(limpios.productoId);

  if (!producto || !producto.activo) {
    throw new Error("El producto seleccionado no está disponible.");
  }

  const almacen = obtenerAlmacenMock();

  if (producto.requiereSerie) {
    const disponibles = almacen.unidades.filter(
      (unidad) =>
        unidad.productoId === producto.id &&
        unidad.bodegaId === bodegaId &&
        unidad.estado === "DISPONIBLE"
    ).length;

    const pendientes = calcularPendientesPorEscanear(
      almacen,
      producto.id,
      bodegaId
    );

    const saldoVendible = disponibles - pendientes;
    if (saldoVendible < limpios.cantidad) {
      throw new Error(
        `No hay suficiente saldo vendible en la bodega (disponible: ${Math.max(0, saldoVendible)}).`
      );
    }
  } else {
    const stock = almacen.stockAccesorios.find(
      (item) => item.productoId === producto.id && item.bodegaId === bodegaId
    );

    if (!stock || stock.cantidadDisponible < limpios.cantidad) {
      throw new Error(
        `No hay stock suficiente del accesorio en la bodega (disponible: ${stock?.cantidadDisponible ?? 0}).`
      );
    }

    stock.cantidadDisponible -= limpios.cantidad;
    stock.cantidadReservada += limpios.cantidad;
  }

  const numero = almacen.siguienteConsecutivoPedido;
  almacen.siguienteConsecutivoPedido += 1;
  const codigo = `PED-2026-${String(numero).padStart(4, "0")}`;

  const nuevoPedido: Pedido = {
    id: `pedido-${Date.now()}-${numero}`,
    codigo,
    bodegaId,
    clienteNombre: limpios.clienteNombre,
    clienteDocumento: limpios.clienteDocumento,
    clienteTelefono: limpios.clienteTelefono,
    clienteDireccion: limpios.clienteDireccion,
    clienteCiudad: limpios.clienteCiudad,
    productoId: producto.id,
    productoSku: producto.sku,
    productoNombre: producto.nombre,
    cantidad: limpios.cantidad,
    precioUnitario: producto.precioVenta,
    total: producto.precioVenta * limpios.cantidad,
    estado: "PENDIENTE_DESPACHO",
    fechaCreacion: new Date().toISOString(),
  };

  almacen.pedidos = [nuevoPedido, ...almacen.pedidos];

  return { ...nuevoPedido };
}

export async function cancelarPedido(id: string): Promise<Pedido> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "pedidos")) {
    throw new Error("No tienes permisos para cancelar pedidos.");
  }

  const validacionId = esquemaId.safeParse(id);
  if (!validacionId.success) {
    throw new Error(validacionId.error.issues[0]?.message ?? "ID inválido.");
  }

  const almacen = obtenerAlmacenMock();
  const pedido = almacen.pedidos.find((item) => item.id === validacionId.data);

  if (!pedido) {
    throw new Error("No se encontró el pedido.");
  }

  if (pedido.estado === "DESPACHADO" || pedido.estado === "CANCELADO") {
    throw new Error("Este pedido no se puede cancelar.");
  }

  const producto = await obtenerProductoPorId(pedido.productoId);
  liberarReservasDePedido(almacen, pedido, producto?.requiereSerie ?? true);

  pedido.estado = "CANCELADO";

  return { ...pedido };
}

export async function cambiarEstadoPedido(
  id: string,
  estado: EstadoPedido
): Promise<Pedido> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "pedidos")) {
    throw new Error("No tienes permisos para cambiar el estado desde Pedidos.");
  }

  const validacionId = esquemaId.safeParse(id);
  if (!validacionId.success) {
    throw new Error(validacionId.error.issues[0]?.message ?? "ID inválido.");
  }

  const almacen = obtenerAlmacenMock();
  const pedido = almacen.pedidos.find((item) => item.id === validacionId.data);

  if (!pedido) {
    throw new Error("No se encontró el pedido.");
  }

  if (pedido.estado !== "PENDIENTE_DESPACHO") {
    throw new Error("El pedido no está pendiente de preparación.");
  }

  if (estado !== "EN_PREPARACION") {
    throw new Error("El estado solicitado no es válido para esta operación.");
  }

  pedido.estado = estado;
  pedido.fechaInicioPreparacion = new Date().toISOString();

  return { ...pedido };
}

export async function despacharPedido(
  id: string,
  datos: {
    transportista: string;
    guia: string;
    series: string[];
  }
): Promise<Pedido> {
  const sesion = await requerirSesion();

  if (sesion.rol !== "ADMIN") {
    throw new Error("Operación restringida. Usa el flujo autorizado de despachos.");
  }

  const { pedidoActualizado } = await ejecutarConfirmacionDespacho(sesion, {
    pedidoId: id,
    transportista: datos.transportista,
    guia: datos.guia,
    series: datos.series,
  });

  return pedidoActualizado;
}

export async function obtenerPedidosDespacho(): Promise<PedidoDespacho[]> {
  const sesion = await requerirSesion();

  if (!puedeVerModulo(sesion.rol, "despachos")) {
    throw new Error("No tienes permisos para acceder a despachos.");
  }

  if (sesion.rol === "OPERADOR" && !sesion.bodegaId) {
    throw new Error("Tu usuario operador no tiene una bodega asignada.");
  }

  const almacen = obtenerAlmacenMock();
  const visibles = almacen.pedidos.filter((pedido) => {
    const estadoActivo =
      pedido.estado === "PENDIENTE_DESPACHO" ||
      pedido.estado === "EN_PREPARACION";
    if (!estadoActivo) return false;
    if (sesion.rol === "OPERADOR") {
      return pedido.bodegaId === sesion.bodegaId;
    }
    return true;
  });

  const resultado: PedidoDespacho[] = [];
  for (const pedido of visibles) {
    const producto = await obtenerProductoPorId(pedido.productoId);
    resultado.push(
      proyectarPedidoDespacho(pedido, almacen, producto?.requiereSerie ?? true)
    );
  }

  return resultado;
}

export async function prepararPedidoParaDespacho(
  pedidoId: string
): Promise<PedidoDespacho> {
  const sesion = await requerirSesion();
  const validacionId = esquemaId.safeParse(pedidoId);

  if (!validacionId.success) {
    throw new Error(validacionId.error.issues[0]?.message ?? "ID inválido.");
  }

  const almacen = obtenerAlmacenMock();
  const pedido = almacen.pedidos.find((item) => item.id === validacionId.data);

  if (!pedido) {
    throw new Error("No se encontró el pedido.");
  }

  verificarPermisoBodegaDespacho(sesion, pedido);

  if (pedido.estado === "EN_PREPARACION") {
    throw new Error("El pedido ya fue tomado en preparación por otra operación.");
  }

  if (pedido.estado === "DESPACHADO") {
    throw new Error("El pedido ya fue despachado.");
  }

  if (pedido.estado === "CANCELADO") {
    throw new Error("El pedido fue cancelado y no se puede preparar.");
  }

  if (pedido.estado !== "PENDIENTE_DESPACHO") {
    throw new Error("El pedido ya no está pendiente de despacho.");
  }

  pedido.estado = "EN_PREPARACION";
  pedido.fechaInicioPreparacion = new Date().toISOString();

  const producto = await obtenerProductoPorId(pedido.productoId);
  return proyectarPedidoDespacho(
    pedido,
    almacen,
    producto?.requiereSerie ?? true
  );
}

export async function confirmarDespachoPedido(datos: {
  pedidoId: string;
  transportista: string;
  guia: string;
  series?: string[];
  cantidadAccesorios?: number;
}): Promise<ResumenDespacho> {
  const sesion = await requerirSesion();
  const { resumen } = await ejecutarConfirmacionDespacho(sesion, datos);
  return resumen;
}
